export default {
  id:'3-5', area:'heights', name:'The Long Breath', w:36, h:44, begin:'p', owned:'psaw', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'Breathe in for a whole year. Now up.',
  map:`
start 4 39
b # 0 0 2 44
b # 34 0 2 44
b # 2 40 32 4
ledge 8 37 3
ledge 13 34 3
ledge 8 31 3
b # 12 28 8 2
nest 15 27
a u 23 12 3 20
b # 27 15 7 2
b o 30 25 4 1
kit 32 24 10
nest 30 14
vine 26 5 8
b o 18 6 8 1
flower 14 5 3
b # 3 5 9 2
bee b 15 2 2 240
exit 5 4
go 9 36 w
go 14 33 w
go 9 30 w
go 15 27
go 30 14
go 26 7 p 34
go 22 5
go 10 4
go 5 4
`};
