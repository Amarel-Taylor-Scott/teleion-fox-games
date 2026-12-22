// Colours. Every place has two sets: now, then.
const p = (sky, far, top, soil, x) => ({ sky, far, top, soil, ...x });
export const PAL = {
  valley:[
    p([[0,'#2c2f63'],[.35,'#8a4f82'],[.62,'#e07a62'],[.82,'#ffb765'],[1,'#ffe0a0']], ['#b8688a','#8c4c78','#5e3563','#3a2349'], ['#ffd45e','#ee9a34','#b85a2a','#7c3a2c'], ['#8a5148','#643a40','#452a3a','#2c1c2e'],
      { leaf:['#7c2f2a','#c2502a','#f0862f','#ffc452'], wood:['#3a2230','#5c3638','#8a5444','#b87a54'], stone:['#4a3a50','#6c5468','#927484','#b89a9c'], water:['#7a4a7c','#f0a070','#ffe0a0'], amb:'#f6e2d6', light:'#ffcf80', fall:'leaves', sun:[352,150,'#fff0b8'], trees:'round', mist:'#ffb87a' }),
    p([[0,'#16264f'],[.4,'#3f6ba8'],[.75,'#98c4e4'],[1,'#e8f6fc']], ['#a9cbe8','#7fa6d0','#547cb0','#335488'], ['#ffffff','#d8ecfa','#9cc2e4','#6a92c4'], ['#5a78ac','#425a90','#2f4274','#202e58'],
      { leaf:['#5a7cb0','#8fb2dc','#c8e0f4','#ffffff'], wood:['#27305a','#3a4878','#566a9c','#8098c4'], stone:['#33456f','#4e648f','#7690b8','#a8c0dc'], water:['#4a7cb8','#a8dcf4','#ffffff'], amb:'#dfeaff', light:'#bfe8ff', fall:'snow', sun:[352,70,'#f4fbff'], trees:'bare', mist:'#d4ecfa' })],
  river:[
    p([[0,'#17486e'],[.45,'#4aa0a6'],[.8,'#c4dca0'],[1,'#fbeeb0']], ['#7cbcae','#4c9490','#2c6a72','#1a4656'], ['#d2e868','#86b848','#4a8444','#2c5a42'], ['#80644e','#5e4844','#43343c','#2a2430'],
      { leaf:['#1e5a4c','#3c8a50','#7cb84c','#cce868'], wood:['#33262e','#594038','#8c6444','#c09058'], stone:['#33505a','#4c7074','#749a94','#a8c4b0'], water:['#1f6a80','#5cc0b8','#e8ffe0'], amb:'#eef6ea', light:'#ffe9a0', fall:'motes', sun:[110,70,'#fffbd0'], trees:'round', mist:'#c8ecc8' }),
    p([[0,'#2c2f6c'],[.45,'#7a78c0'],[.8,'#d0b8e4'],[1,'#ffe8f2']], ['#bcb0e0','#9088c8','#6460a4','#403f7c'], ['#ffffff','#e6e4fa','#b4b0e4','#8480c4'], ['#6c68ac','#504c8c','#3a376e','#282650'],
      { leaf:['#6a66aa','#a09ad4','#d8d0f2','#ffffff'], wood:['#2e2a56','#463f76','#6a609c','#988cc4'], stone:['#3e3c70','#5c5a94','#8682bc','#b8b4e0'], water:['#5a68b8','#b8c8f8','#ffffff'], amb:'#ece4ff', light:'#e8d8ff', fall:'snow', sun:[110,90,'#fff6ff'], trees:'bare', mist:'#ecdcf8' })],
  marsh:[
    p([[0,'#0a1030'],[.45,'#16325a'],[.8,'#2c6a72'],[1,'#6cae88']], ['#2c6470','#1e4a5c','#143348','#0d2136'], ['#a4ec7c','#4cae74','#28705e','#184a4c'], ['#36505c','#263a4a','#1a2838','#101a28'],
      { leaf:['#123c40','#1e6054','#3c9468','#90d878'], wood:['#141c2a','#22303c','#384c50','#587068'], stone:['#1c2c3c','#2e4454','#4a6870','#789890'], water:['#0e3448','#3c9c90','#d8ffb0'], amb:'#7c94c0', light:'#e4ff8c', fall:'flies', sun:[380,56,'#eaf4d8'], trees:'willow', mist:'#58b094', night:1 }),
    p([[0,'#0a0a30'],[.45,'#2f2468'],[.8,'#7a4c9c'],[1,'#e09cc0']], ['#6c5ca8','#4c4488','#343068','#22204c'], ['#f0f0ff','#b8b8f0','#7c7cc8','#54529c'], ['#4c4a84','#383666','#28264c','#1a1836'],
      { leaf:['#38366c','#5c5aa0','#9a98d8','#e8e4ff'], wood:['#1c1a3a','#2e2a54','#4a4478','#7068a4'], stone:['#2a2852','#403e74','#6462a0','#9894cc'], water:['#2c2c70','#8890e0','#ffffff'], amb:'#8c88d0', light:'#ffc8f0', fall:'snow', sun:[380,56,'#fff0ff'], trees:'bare', mist:'#a07cc0', night:1, aurora:1 })],
  frost:[
    p([[0,'#33265e'],[.38,'#a04c78'],[.66,'#f08468'],[.86,'#ffc47c'],[1,'#fff0b8']], ['#d08494','#a45c80','#6c3e68','#432850'], ['#fff2dc','#f4bca4','#c0808c','#885474'], ['#8c5c70','#664258','#472e48','#2e1e36'],
      { leaf:['#4c2c50','#7c4460','#b86c70','#f0a884'], wood:['#34203a','#54324a','#80505c','#b07c74'], stone:['#54384e','#785068','#a07482','#cca4a0'], water:['#8c4c74','#f0a484','#fff0c8'], amb:'#f8e0dc', light:'#ffd890', fall:'petals', sun:[240,140,'#fffbd8'], trees:'pine', mist:'#ffc890' }),
    p([[0,'#06122e'],[.4,'#124a7c'],[.75,'#3c9cb8'],[1,'#b8f0e8']], ['#5cacc8','#34809f','#1e5880','#123a60'], ['#f8ffff','#b4ecf4','#64b0d4','#3a7cac'], ['#346898','#264e7c','#1a3860','#102444'],
      { leaf:['#1c4c74','#3480a4','#78c4d8','#e8ffff'], wood:['#122844','#1e4064','#345f88','#5c90b0'], stone:['#1c3c60','#305c84','#5288ac','#8cc0d4'], water:['#1c5c90','#7cd8e8','#ffffff'], amb:'#c4e0f8', light:'#a8fff4', fall:'blizzard', sun:[240,64,'#eaffff'], trees:'pine', mist:'#98e4ec', aurora:1 })],
  cave:[
    p([[0,'#1a1038'],[1,'#5a3478']], ['#8a5cb0','#5c3c8c','#3c2868','#241844'], ['#ffc8f0','#c884d8','#8450a8','#583884'], ['#6c4890','#4c3270','#34224f','#201534'],
      { leaf:['#4c2c80','#8450b8','#c88ce8','#ffd8ff'], wood:['#2a1a40','#463060','#6e4c8c','#a080b8'], stone:['#3c2860','#5c4088','#8464b4','#bc9cdc'], water:['#3a2070','#c080f0','#ffe0ff'], amb:'#d8c4f0', light:'#ff9cec', fall:'motes', sun:[240,140,'#ffffff'], trees:'crystal', mist:'#b878d8' }),
    p([[0,'#04162c'],[1,'#1c6080']], ['#50b4c4','#2c7c98','#1a5474','#0f3450'], ['#ffffff','#b8f4f4','#5cc0d0','#348aa4'], ['#2c7088','#1e5068','#14384e','#0c2438'],
      { leaf:['#1a6484','#38a4bc','#84e4e8','#f0ffff'], wood:['#10283c','#1c4458','#347084','#68a8b4'], stone:['#184860','#2a6c84','#4c9cac','#90d4d8'], water:['#145878','#78e8f0','#ffffff'], amb:'#c0e8f0', light:'#7cfff0', fall:'snow', sun:[240,64,'#ffffff'], trees:'crystal', mist:'#6cd0d8' })],
};
export const palOf = L => PAL[L.cave ? 'cave' : L.area];
export const AREA = { valley:'Fox Valley', river:'Still River', marsh:'Firefly Marsh', frost:'Frostspine' };
