(function(){
  'use strict';
  const $=s=>document.querySelector(s);
  const el=(tag,cls,text)=>{ const x=document.createElement(tag); if(cls)x.className=cls; if(text!==undefined)x.textContent=text; return x; };
  const tz='America/Argentina/Buenos_Aires';
  const money=n=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS'}).format(Number(n));
  const dateLabel=d=>new Intl.DateTimeFormat('es-AR',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:tz}).format(new Date(d+'T12:00:00-03:00'));
  const timeLabel=t=>new Intl.DateTimeFormat('es-AR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:tz}).format(t);
  const stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  const icsText=t=>String(t).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  function button(label,cls,href){
    let a=el('a','bc-button '+cls,label);
    a.href=href; a.target='_blank'; a.rel='noopener noreferrer'; return a;
  }
  function render(data,catalog,service){
    const result=$('#result'), card=result.closest('.card'), heading=card.querySelector('h2');
    heading.hidden=true; card.classList.add('booking-card','is-complete');
    $('.booking-hero').classList.add('booking-complete');
    result.className='booking-confirmation'; result.replaceChildren();
    const start=new Date(data.day+'T'+data.time+':00-03:00');
    const duration=Number(service?.duration);
    const end=new Date(start.getTime()+duration*60000);
    const valid=Number.isFinite(start.getTime())&&Number.isFinite(end.getTime())&&duration>0;
    const icon=el('div','bc-check','✓'); icon.setAttribute('aria-hidden','true');
    const title=el('h2','bc-title','¡Solicitud registrada!');
    title.tabIndex=-1;
    result.append(icon,title,el('p','bc-description','Gracias por elegirnos. Guardamos tu solicitud y el centro confirmará tu turno.'),el('span','bc-status','Pendiente de confirmación'));
    const dl=el('dl','bc-details');
    const row=(label,value)=>{let r=el('div','bc-row');r.append(el('dt','',label),el('dd','',value));dl.append(r);};
    row('Servicio',data.service);
    row('Fecha',dateLabel(data.day));
    row('Horario',valid?timeLabel(start)+' a '+timeLabel(end)+' h':data.time+' h');
    if(service?.professional)row('Profesional',service.professional);
    if(catalog.address)row('Ubicación',catalog.address);
    if(Number.isFinite(Number(data.deposit))&&Number(data.deposit)>0)row('Anticipo solicitado',money(data.deposit));
    result.append(dl);
    if(Number(data.deposit)>0){
      const note=data.payment_url?'Para avanzar con la reserva, aboná el anticipo mediante Mercado Pago.':'El anticipo todavía no está registrado. El centro te indicará cómo abonarlo.';
      result.append(el('div','bc-payment',note));
    }
    const actions=el('div','bc-actions'); result.append(actions);
    if(data.payment_url) actions.append(button('Pagar anticipo con Mercado Pago','bc-pay',data.payment_url));
    if(valid){
      const eventTitle='Turno en '+catalog.name+' (pendiente)';
      const description='Solicitud de turno pendiente de confirmación. Si corresponde, coordiná el anticipo con el centro.';
      const calendar=new URL('https://calendar.google.com/calendar/render');
      const params={action:'TEMPLATE',text:eventTitle,dates:stamp(start)+'/'+stamp(end),stz:tz,etz:tz,details:description,location:catalog.address||''};
      for(const [k,v] of Object.entries(params))calendar.searchParams.set(k,v);
      const g=button('Agregar a Google Calendar','bc-google',calendar.href);
      let gi=el('span','bc-google-icon','31'); gi.setAttribute('aria-hidden','true'); g.prepend(gi); actions.append(g);
      let download=el('button','bc-button bc-ics','Descargar para Apple Calendar / Outlook');
      download.type='button'; download.addEventListener('click',()=>{
        const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Modo Propio//Reservas//ES','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+data.reference+'@modopropio','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+icsText(eventTitle),'DESCRIPTION:'+icsText(description),'LOCATION:'+icsText(catalog.address||''),'STATUS:TENTATIVE','END:VEVENT','END:VCALENDAR',''];
        const href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
        const a=document.createElement('a'); a.href=href; a.download='turno-modo-propio.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(href),1000);
      }); actions.append(download);
      result.append(el('p','bc-note','Agendar el evento en tu calendario personal no confirma el turno ni modifica el estado de la reserva.'));
    }
    result.append(el('p','bc-reference','Referencia: '+data.reference));
    title.focus();
  }
  window.renderBookingConfirmation=render;
})();
