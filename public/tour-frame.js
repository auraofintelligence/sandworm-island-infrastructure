// Only the compact tour embeds these views. The full project pages keep all controls.
// The long `:not()` outranks every phone layout, so no row of buttons can come back.
if(window.parent!==window&&new URLSearchParams(location.search).has('quick')){
 const style=document.createElement('style');
 style.textContent=':is(body>:not(canvas,main,#credit,#stage),main>:not(canvas,#stage),#stage>:not(canvas,#credit)):not(#a#b#c){display:none!important} #stage{position:absolute!important;inset:0!important;width:auto!important;height:auto!important} #stage>canvas{height:100%!important} body,main{margin:0!important;width:100%!important;height:100%!important;overflow:hidden!important} #credit{font-size:10px!important;left:8px!important;right:auto!important}';
 document.head.append(style)
}
