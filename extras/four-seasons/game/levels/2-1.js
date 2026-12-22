export default {
  id:'2-1', area:'river', name:'Low Water', w:98, h:24, begin:'p', owned:'ps', swim:true, has:['strike', 'dash', 'howl'],
  line:'In August you can walk where the fish live.',
  map:`
start 3 11
b # 0 12 14 12
river 14 13 30 7 0
b # 14 20 30 4
b # 24 3 3 14
p x 24 17 3 3
burr s 28 19 6
bloom s 41 19
b # 38 16 2 1
kit 17 19 4
b # 44 12 12 12
nest 47 11
flower 58 11 3
flower 64 10 3
spit b 73 11 -1 120
b # 70 12 28 12
burr b 78 11 6
exit 92 11
go 12 11
go 30 19 s
go 46 11
go 59 10 s
go 65 9 s
go 75 11
go 92 11
`};
