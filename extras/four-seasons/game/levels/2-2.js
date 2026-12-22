export default {
  id:'2-2', area:'river', name:'Nettles and Honey', w:92, h:18, begin:'p', owned:'ps', swim:true, has:['strike', 'dash', 'howl'],
  line:'If you fall, fall on something that throws you back.',
  map:`
start 3 12
b # 0 13 10 5
b # 12 15 4 3
bloom s 13 14
b # 20 9 3 9
b # 25 15 4 3
bloom s 26 14
b o 28 8 3 1
kit 29 7 5
b # 34 8 3 10
vine 40 1 9
bee b 42 5 1 220
vine 45 1 9
b # 49 9 12 9
nest 52 8
puff b 64 6
puff b 69 6
puff b 74 6
b # 79 9 13 9
exit 87 8
go 21 8
go 35 7
go 51 8
go 81 8
go 87 8
`};
