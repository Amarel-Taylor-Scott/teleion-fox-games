export default {
  id:'2-4', area:'river', name:'Leaf Fall', w:104, h:24, begin:'p', owned:'psa', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'Each leaf falls once. There are a great many leaves.',
  map:`
start 3 9
b # 0 10 10 14
leaf a 12 2 5 20 340 .1
leaf a 19 2 5 20 340 .25
leaf a 26 2 5 20 340 .4
b # 33 12 11 12
nest 37 11
vine 47 3 9
leaf a 51 0 4 20 380 .2
flower 58 9 3
vine 64 1 8
b # 67 9 10 15
nest 70 8
a < 77 0 14 24
vine 80 2 9
b o 81 3 3 1
kit 82 2 6
flower 83 9 3
b # 91 9 13 15
exit 98 8
do ride 14 9 a
do ride 21 9 a
do ride 28 9 a
go 36 11
go 48 4 p 34
go 59 8 s
go 69 8
go 84 8 s
go 93 8
go 98 8
`};
