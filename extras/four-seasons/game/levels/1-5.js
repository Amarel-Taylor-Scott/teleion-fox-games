export default {
  id:'1-5', area:'hill', name:'Upstairs, Downstairs', w:34, h:40, begin:'p', owned:'ps', swim:true, has:['strike', 'dash', 'howl'],
  line:'A tree is a stair, if you ask it in the right month.',
  map:`
start 4 35
b # 0 0 2 40
b # 32 0 2 40
b # 2 36 30 4
vine 10 28 7
b o 11 29 5 1
flower 18 27 3
flower 23 24 3
b # 27 21 5 2
nest 29 20
vine 25 13 7
b o 20 14 5 1
bloom s 21 13
bee b 12 11 2 240
b # 4 7 14 2
b o 29 11 3 1
kit 30 10 3
exit 6 6
go 13 28
go 19 26 s
go 24 23 s
go 29 20
go 22 13
go 15 6
go 6 6
`};
