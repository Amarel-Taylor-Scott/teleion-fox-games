export default {
  id:'canopy-3', area:'canopy', name:'Up the Sunbeam', w:36, h:40, swim:true, rule:'realm', mech:['cloud'], has:['strike', 'dash', 'glide', 'cloud'],
  line:'The tree went on. The branches did not.',
  high:true,
  map:`
start 5 35
b # 0 0 2 40
b # 34 0 2 40
b # 2 36 14 4
ray 10 30
ray 14 26
b # 20 24 9 2
nest 23 23
ray 14 20
ray 9 16
b o 3 13 4 1
kit 4 12 7
b # 12 13 8 2
nest 16 12
ray 25 9
ray 29 5
b # 8 3 13 2
exit 10 2
go 14 35
do ray 10 30
do ray 14 26
go 23 23
do ray 14 20
do ray 9 16
go 16 12
do ray 25 9
do ray 29 5
go 18 2
go 10 2
`};
