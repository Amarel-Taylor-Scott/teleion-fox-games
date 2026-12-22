export default {
  id:'4-2', area:'wheel', name:'The Mill Lock', w:92, h:26, begin:'p', owned:'psaw', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'Water is a stair too, but a slow one.',
  map:`
start 3 17
b # 0 18 10 8
river 10 18 24 7 6
b # 10 25 24 1
b # 20 0 3 16
b # 34 9 8 17
nest 37 8
river 42 14 20 6 0
b # 42 20 20 6
b # 50 0 3 17
pa x 50 17 3 3
kit 45 19 11
burr s 54 19 5
b # 62 14 10 12
nest 65 13
ledge 66 11 3
ledge 69 8 3
b # 73 5 19 21
exit 86 4
go 8 17
go 36 8
go 41 8
go 57 19 s
go 64 13
go 70 7 w
go 75 4
go 86 4
`};
