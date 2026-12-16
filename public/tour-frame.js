// Only the compact tour embeds these views. The full project pages keep all controls.
if(window.parent!==window&&new URLSearchParams(location.search).has('quick')){
 const style=document.createElement('style');
 style.textContent='body>:not(canvas,main,#credit),main>:not(canvas){display:none!important} body,main{margin:0!important;width:100%!important;height:100%!important;overflow:hidden!important} #credit{font-size:10px!important;left:8px!important;right:auto!important}';
 document.head.append(style)
}
