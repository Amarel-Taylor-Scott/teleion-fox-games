export default {
  id:'canopy-2', area:'canopy', name:'Catching Rays', w:100, h:18, swim:true, rule:'realm', mech:['cloud'], has:['strike', 'dash', 'glide', 'cloud'],
  line:'Two rays in the pocket, and nothing under the paws.',
  high:true,
  map:`
start 4 10
b # 0 11 10 7
ray 15 6
ray 22 6
b # 36 10 7 8
nest 38 9
ray 41 6
ray 49 4
bee b 54 6 2 220
ray 58 6
b # 68 8 8 10
nest 70 7
b # 80 0 3 13
ray 78 4
b # 87 9 13 9
exit 95 8
go 9 10
go 38 9
go 70 7
go 89 8
go 95 8
`};
