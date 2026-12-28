(function(){
  'use strict';
  function escapeText(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function options(extra){return {background:document.body.dataset.theme==='dark'?'#20232c':'#fffdf9',color:document.body.dataset.theme==='dark'?'#f8fafc':'#2a241f',confirmButtonColor:'#dc6536',cancelButtonColor:'#766b60',buttonsStyling:true,customClass:{popup:'md-sweet-popup'},...extra}}
  window.MovieDialogs={
    async confirm(message){
      const r=await Swal.fire(options({title:'Please confirm',text:message,icon:'question',showCancelButton:true,confirmButtonText:'Continue',cancelButtonText:'Cancel',reverseButtons:true,focusCancel:true}));
      return r.isConfirmed;
    },
    async alert(message){await Swal.fire(options({title:'Movie Diary',text:message,icon:'info',confirmButtonText:'OK'}))},
    async prompt(message){
      const r=await Swal.fire(options({title:'Movie Diary',text:message,input:'text',showCancelButton:true,confirmButtonText:'Continue',cancelButtonText:'Cancel',reverseButtons:true}));
      return r.isConfirmed?r.value:null;
    },
    async addFilm(title){
      const r=await Swal.fire(options({title:'Add this film?',text:'Add “'+title+'” to your archive?',icon:'question',showCancelButton:true,confirmButtonText:'Add film',cancelButtonText:'Cancel',reverseButtons:true,focusCancel:true}));
      return r.isConfirmed;
    },
    async addPerson(name){
      const r=await Swal.fire(options({title:'Add film person?',text:'Add “'+name+'” to Film People?',icon:'question',showCancelButton:true,confirmButtonText:'Add person',cancelButtonText:'Cancel',reverseButtons:true,focusCancel:true}));
      return r.isConfirmed;
    }
  };
})();
