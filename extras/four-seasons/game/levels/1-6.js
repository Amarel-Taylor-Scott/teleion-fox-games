export default {
  id:'1-6', area:'hill', name:'The Flood', w:34, h:70, begin:'p', owned:'ps', swim:true, has:['strike', 'dash', 'howl'],
  line:'Then all the snow of the mountain came down at once, as water.',
  rule:'flood',
  flood:{ from:72, trig:62, v:[.62,.34,.5,.5] },
  map:`
start 4 65
b # 0 0 2 70
b # 32 0 2 70
b # 2 66 30 4
b o 8 62 5 1
b o 15 59 5 1
vine 21 50 8
b o 22 51 6 1
flower 17 48 4
flower 11 45 4
b # 2 42 7 2
nest 4 41
bloom s 7 41
b o 9 34 5 1
vine 16 26 7
b o 17 27 6 1
flower 24 24 4
b # 26 21 6 2
nest 29 20
bloom s 26 20
b o 20 14 5 1
vine 18 7 7
b o 12 8 5 1
b # 2 6 9 2
exit 4 5
go 17 58
go 24 50
go 18 47 s
go 12 44 s
go 5 41
go 11 33
go 19 26
go 25 23 s
go 29 20
go 22 13
go 14 7
go 4 5
`};
