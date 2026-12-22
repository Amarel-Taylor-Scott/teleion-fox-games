export default {
  id:'2-5', area:'river', name:'Three Doors', w:40, h:40, begin:'p', owned:'psa', swim:true, has:['strike', 'dash', 'howl', 'glide'],
  line:'Spring to climb, summer to jump, autumn to fly.',
  map:`
start 4 35
b # 0 0 2 40
b # 38 0 2 40
b # 2 36 36 4
burr b 12 35 6
bloom s 8 35
b o 10 28 5 1
a u 18 13 3 19
b # 23 15 9 2
nest 27 14
b o 34 25 4 1
kit 36 24 7
out 12 27
vine 33 6 8
b o 28 7 5 1
flower 22 5 3
b # 6 6 13 2
exit 8 5
go 12 27
go 27 14
go 30 6
go 23 4 s
go 16 5
go 8 5
`};
