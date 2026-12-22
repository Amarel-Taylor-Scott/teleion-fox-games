export default {
  id:'3-6', area:'heights', name:'The Storm', w:190, h:20, begin:'s', owned:'psaw', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'Run, said the wind, and this time it meant it.',
  rule:'storm',
  storm:{ trig:14, v:[1.6,1.5,2.05,1.3] },
  map:`
start 3 12
b # 0 13 22 7
a > 0 0 190 20
flower 26 12 3
b # 32 12 14 8
burr b 36 11 5
vine 49 3 9
ledge 52 9 4
b # 57 9 14 11
nest 60 8
flower 75 9 3
flower 82 9 3
leaf a 78 1 4 16 300 0
b # 90 12 18 8
nest 95 11
bloom s 107 11
b # 112 6 12 14
nest 115 5
crumb b 126 6 3
crumb b 131 6 3
ledge 136 6 4
b # 142 8 20 12
nest 145 7
burr b 150 7 5
flower 165 8 3
b # 172 8 18 12
exit 184 7
go 20 12
go 34 11
go 59 8
go 92 11
go 114 5
go 144 7
go 160 7
go 174 7
go 184 7
`};
