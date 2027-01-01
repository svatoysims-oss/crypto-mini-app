// CONTINENTAL CLUB WALLET 6
function clubReceipt6(a){
 check(typeof a.target==='string'&&!['academy','deposit'].includes(a.target),'Неверный вид заявки')
 check(!a.target||!a.draft,'Черновик относится только к созданию клуба')
 return {...a,op:'orbitSubmit'}
}
