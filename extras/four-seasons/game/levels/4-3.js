export default {
  id:'4-3', area:'wheel', name:'White Owls', w:112, h:18, begin:'p', owned:'psaw', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'Snow covers the grass. Owls know that.',
  map:`
start 3 12
b # 0 13 112 5
owl b 18 4 10 30 340 13
ps g 13 12 4 1
ps g 22 12 4 1
nest 34 12
b # 38 0 22 5
icicle w 42 5
icicle w 47 5
icicle w 52 5
bee s 44 9 4 260
bee s 53 9 4 260 .5
a < 38 5 22 8
spit p 60 12 -1 100
nest 63 12
b . 69 13 15 5
a > 67 0 18 18
nest 86 12
jet b 90 12 4 0
ledge 92 10 3
ledge 95 7 3
b # 99 4 13 14
exit 107 3
go 15 12
go 24 12
go 35 12
go 64 12
go 86 12
go 96 6 w
go 101 3
go 107 3
`};
