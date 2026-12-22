export default {
  id:'1-4', area:'hill', name:'Bee Weather', w:102, h:18, begin:'p', owned:'ps', swim:true, has:['strike', 'dash', 'howl'],
  line:'The bees were not angry. They were busy.',
  map:`
start 3 12
b # 0 13 12 5
glyph 7 10 dash
b # 20 13 8 5
glyph 24 10 strike
puff b 33 9
bee b 37 7 1 200
b # 41 12 10 6
nest 44 11
bloom s 49 11
b # 52 3 3 15
b # 55 12 20 6
burr b 59 11 5
bloom s 66 11
b o 67 5 3 1
kit 68 4 2
bee b 70 9 2 220
river 75 14 12 3 3
b # 75 17 12 1
b # 87 9 15 9
exit 97 8
go 10 12
go 22 12
go 43 11
go 53 2
go 58 11
go 74 11
go 89 8
go 97 8
`};
