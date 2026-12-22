export default {
  id:'4-5', area:'wheel', name:'One Crossing', w:128, h:20, begin:'p', owned:'psaw', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'She did it in one breath. Ask anybody.',
  map:`
start 3 11
b # 0 12 8 8
flower 11 11 3
vine 18 3 9
ledge 22 7 3
crumb w 27 7 3
a > 30 0 15 20
b o 43 11 5 1
s # 49 15 4 1
bloom s 50 14
vine 57 1 8
puff b 61 5
ledge 65 7 4
b # 72 8 8 12
nest 75 7
leaf a 84 0 4 19 330 0
leaf a 90 0 4 19 330 .5
flower 96 9 3
vine 102 1 9
ledge 106 6 3
b # 112 8 16 12
exit 123 7
go 12 10 s
go 23 6 w
do ride 27 6 w
go 37 7 a 34
go 45 10
go 66 6 w
go 74 7
go 97 8 s
go 107 5 w
go 114 7
go 123 7
`};
