'use strict';
const {test,expect}=require('../fixtures');const db=require('../helpers/db');
const {loginWithToken,openBoard}=require('../helpers/auth');
const call=(page,method,...args)=>page.evaluate(async({method,args})=>{try{return await Meteor.callAsync(method,...args);}catch(error){throw new Error(`${error.error}: ${error.reason||error.message}`);}},{method,args});
for(const chunked of [false,true]){
test(chunked ? 'administrator resumes persisted rollover chunks from Sprints' : 'administrator resumes an interrupted close from Sprints without bypassing History recovery',async({page,browser,user,user2,board})=>{
 const viewerContext=await browser.newContext();
 try{
  await loginWithToken(page,user.id,user.token);await openBoard(page,board.boardId,board.slug);
  const sprint=await call(page,'scrum.saveSprint',board.boardId,null,{name:'Interrupted close',plannedStart:'2026-09-01',plannedEnd:'2026-09-30'},null);
  const next=await call(page,'scrum.saveSprint',board.boardId,null,{name:'Recovery destination'},null);
  const [card, completed]=db.find('cards',{boardId:board.boardId});
  db.updateOne('cards',{_id:completed._id},{$set:{dueComplete:true}});
  await call(page,'scrum.updateCard',board.boardId,card._id,{sprintId:sprint._id},0);
  await call(page,'scrum.updateCard',board.boardId,completed._id,{sprintId:sprint._id},0);
  const active=await call(page,'scrum.startSprint',board.boardId,sprint._id,sprint.revision);
  const before=db.findOne('cards',{_id:card._id});
  const finished=db.findOne('cards',{_id:completed._id});
  const plan=[
    {cardId:card._id,revision:before.scrumRevision,before:before.scrum,after:{...before.scrum,sprintId:next._id,pastSprintIds:[sprint._id]}},
    {cardId:completed._id,revision:finished.scrumRevision,before:finished.scrum,after:{...finished.scrum,sprintId:null,pastSprintIds:[sprint._id]}}
  ];
  // Reproduce the persisted checkpoint after closing, before moving the card.
  db.updateOne('scrumSprints',{_id:sprint._id},{$set:{state:'closed',revision:active.revision+1,closedFromRevision:active.revision,rolloverSprintId:next._id,
   completedAt:new Date(),closeSnapshot:{...active.startSnapshot,at:new Date()},
   ...(chunked ? {rolloverPending:true,rolloverTotal:2001,rolloverDone:1999,rolloverError:'Interrupted'} : {rolloverPending:plan})}});
  if(chunked){
    for(const [index,row] of plan.entries()){
      const chunk=index+1;
      db.insertOne('scrumRolloverRows',{_id:sprint._id+':rollover:'+chunk,boardId:board.boardId,sprintId:sprint._id,chunk,rows:[row]});
    }
  }
  db.insertOne('scrumHistoryPending',{_id:board.boardId,rowId:'pending-history',userId:user.id,direction:'undo'});
  await expect(call(page,'scrum.configure',board.boardId,{productGoal:'Must wait'})).rejects.toThrow(/scrum-history-pending/);
  await expect(call(page,'scrum.closeSprint',board.boardId,sprint._id,active.revision,next._id)).rejects.toThrow(/scrum-history-pending/);
  expect(db.findOne('cards',{_id:card._id}).scrum.sprintId).toBe(sprint._id);
  db.deleteOne('scrumHistoryPending',{_id:board.boardId});
  if(chunked){
    db.updateOne('scrumSprints',{_id:sprint._id},{$set:{
      rolloverLease:{owner:'previous-server',until:new Date(Date.now()+60000)}
    }});
    const retry=()=>call(page,'scrum.closeSprint',board.boardId,sprint._id,active.revision,next._id).catch(error=>{
      if(!error.message.includes('scrum-conflict')) throw error;
    });
    await retry();
    expect(db.find('scrumRolloverRows',{sprintId:sprint._id})).toHaveLength(2);
    expect(db.findOne('cards',{_id:card._id}).scrum.sprintId).toBe(sprint._id);
    const changed={...finished.scrum,issueType:'Bug'};
    db.updateOne('cards',{_id:completed._id},{$set:{scrum:changed,scrumRevision:finished.scrumRevision+1}});
    db.updateOne('scrumSprints',{_id:sprint._id},{$set:{'rolloverLease.until':new Date(0)}});
    // Weddy runs the retry asynchronously. WeLite returns a conflict from the request.
    await expect.poll(async ()=>{
      await retry();
      return db.find('scrumRolloverRows',{sprintId:sprint._id}).map(row=>row.chunk);
    }).toEqual([2]);
    await expect.poll(()=>db.findOne('scrumSprints',{_id:sprint._id}).rolloverError || '').toMatch(/^(?!Interrupted$).+/);

    expect(db.findOne('cards',{_id:completed._id}).scrum).toEqual(changed);
    db.updateOne('cards',{_id:completed._id},{$set:{scrum:finished.scrum,scrumRevision:finished.scrumRevision}});
    db.updateOne('scrumSprints',{_id:sprint._id},{$set:{
      rolloverLease:{owner:'previous-server',until:new Date(0)}
    }});
  }
  db.updateOne('boards',{_id:board.boardId},{$push:{members:{userId:user2.id,isActive:true,isAdmin:false,isReadOnly:true}}});
  const viewer=await viewerContext.newPage();
  await loginWithToken(viewer,user2.id,user2.token);await openBoard(viewer,board.boardId,board.slug);
  await viewer.locator('.js-toggle-board-view').first().click();await viewer.locator('.pop-over .js-open-sprints-view').click();
  await viewer.locator('.js-scrum-sprint').selectOption(sprint._id);
  await expect(viewer.locator('.js-scrum-resume-close')).toHaveCount(0);
  await expect(viewer.locator('.js-scrum-rollover-error')).toHaveCount(0);
  await expect(call(viewer,'scrum.closeSprint',board.boardId,sprint._id,active.revision,next._id)).rejects.toThrow(/not-authorized/);
  await page.locator('.js-toggle-board-view').first().click();await page.locator('.pop-over .js-open-sprints-view').click();
  await page.locator('.js-scrum-sprint').selectOption(sprint._id);
  if(chunked) await expect(page.locator('.js-scrum-rollover-error')).toBeVisible();
  if(chunked && process.env.WELITE_TEST_RESULTS){
    await expect(page.locator('.js-scrum-rollover-progress')).toContainText('2000 of 2001');
  }
  const closeRequests=[];
  page.on('request', request=>{
    if(request.method()==='POST' && request.url().includes('scrum.closeSprint')) closeRequests.push(request);
  });
  await page.locator('.js-scrum-resume-close').click();
  await expect.poll(()=>db.findOne('cards',{_id:card._id}).scrum.sprintId).toBe(next._id);
  await expect(page.locator('.js-scrum-resume-close')).toHaveCount(0);
  expect(closeRequests).toHaveLength(1);
  await expect(page.locator('.js-scrum-rollover-error')).toHaveCount(0);
  await expect(page.locator('.js-scrum-rollover-progress')).toHaveCount(0);
  const saved=db.findOne('cards',{_id:completed._id});
  expect(saved.scrum.sprintId).toBeNull();
  expect(saved.scrum.pastSprintIds).toContain(sprint._id);
  expect(db.findOne('scrumSprints',{_id:sprint._id}).rolloverPending).toEqual(chunked ? undefined : []);
  if(chunked){
    expect(db.findOne('scrumRolloverRows',{sprintId:sprint._id})).toBeNull();
    const history=db.find('changeHistory',{boardId:board.boardId,batchId:`scrum-close-${sprint._id}-${active.revision}`});
    expect(history.flatMap(row=>row.newContent.records.map(record=>record.id)).sort()).toEqual([card._id,completed._id].sort());
  }
 }finally{await viewerContext.close();db.deleteOne('scrumHistoryPending',{_id:board.boardId});for(const c of ['scrumSprints','scrumReleases','scrumEvents','scrumRolloverRows'])db.deleteMany(c,{boardId:board.boardId});}
});
}

test('a large sprint close saves a rollover and moves cards in the background', async ({page,user,board})=>{
  test.setTimeout(120000);
  const marker={boardId:board.boardId,largeCloseFixture:true};
  try{
    await loginWithToken(page,user.id,user.token);
    await openBoard(page,board.boardId,board.slug);
    const sprint=await call(page,'scrum.saveSprint',board.boardId,null,
      {name:'Large close',plannedStart:'2026-09-01',plannedEnd:'2026-09-30'},null);
    const seed=db.find('cards',{boardId:board.boardId})[0];
    db.insertMany('cards',Array.from({length:2001},(_,i)=>({...marker,_id:sprint._id+'-card-'+i,
      title:'Sprint card',listId:seed.listId,swimlaneId:seed.swimlaneId,archived:false,scrum:{sprintId:sprint._id}})));
    const active=await call(page,'scrum.startSprint',board.boardId,sprint._id,sprint.revision);
    const closed=await call(page,'scrum.closeSprint',board.boardId,sprint._id,active.revision,null);
    expect([closed.state,closed.rolloverPending,closed.rolloverTotal]).toEqual(['closed',true,2001]);
    await expect.poll(()=>db.findOne('scrumSprints',{_id:sprint._id}).rolloverPending,{timeout:90000}).toBeUndefined();
    expect(db.find('cards',{...marker,'scrum.sprintId':sprint._id},{_id:1})).toHaveLength(0);
    expect(db.find('scrumRolloverRows',{sprintId:sprint._id},{_id:1})).toHaveLength(0);
    const history=db.find('changeHistory',{boardId:board.boardId,batchId:`scrum-close-${sprint._id}-${active.revision}`});
    expect(history.flatMap(row=>row.newContent.records)).toHaveLength(2002);
  }finally{
    db.deleteMany('cards',marker);
    for(const collection of ['scrumSprints','scrumSnapshotRows','scrumRolloverRows']) db.deleteMany(collection,{boardId:board.boardId});
  }
});
