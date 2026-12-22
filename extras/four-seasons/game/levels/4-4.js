export default {
  id:'4-4', area:'wheel', name:'The Highest Orchard', w:40, h:60, begin:'p', owned:'psaw', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'Somebody had planted trees up there. Somebody with patience.',
  map:`
start 4 55
b # 0 0 2 60
b # 38 0 2 60
b # 2 56 36 4
bloom s 8 55
b o 10 48 5 1
vine 18 39 9
b o 19 40 5 1
ledge 26 38 3
ledge 31 35 3
b # 30 31 8 2
nest 34 30
a u 26 17 3 16
b # 14 19 10 2
nest 17 18
flower 9 17 3
flower 4 14 3
vine 9 4 8
b o 10 5 6 1
crumb b 18 5 3
b # 24 5 14 2
exit 34 4
go 12 47
go 21 39
go 27 37 w
go 34 30
go 19 18
go 5 13 s
go 12 4
go 26 4
go 34 4
`};
