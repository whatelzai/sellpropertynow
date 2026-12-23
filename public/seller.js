const form=document.querySelector('#seller')
const step=form.querySelector('#step')
const submit=form.querySelector('.button')
const back=form.querySelector('[type=button]')
const last=form.querySelector('#last')
const uploads=form.querySelector('[type=file]')
const consent=form.querySelector('[type=checkbox]')
const message=document.querySelector('#message')
let page=0, groups=[]
const fields={}
const progress=form.querySelector('#progress')
function updateProgress(){
  const required=Object.entries(fields).filter(([key])=>key!=='rent'||fields.occupancy.value==='Tenanted')
  const completed=required.filter(([,field])=>field.value.trim() && field.validity.valid).length
  const fraction=(completed+Number(consent.checked))/(required.length+1)
  progress.style.setProperty('--filled',fraction)
  progress.setAttribute('aria-valuenow',Math.round(fraction*100))
}
form.addEventListener('input',updateProgress)
function show(index,focus=true){
  page=index
  const final=page===groups.length-1
  step.textContent=groups[page][0]
  for(const [i,[,items]] of groups.entries()){
    for(const [key] of items){
      const field=fields[key]
      field.disabled=page!==i || (key==='rent' && fields.occupancy.value!=='Tenanted')
      field.parentElement.hidden=field.disabled
    }
  }
  back.hidden=!page
  last.hidden=consent.disabled=uploads.disabled=!final
  submit.textContent=final?'Send enquiry':'Continue →'
  submit.disabled=false
  message.textContent=''
  updateProgress()
  if(focus) step.focus()
}
fetch('/questions.json').then(r=>r.json()).then(data=>{
  groups=data
  for(const [key,label,type] of groups.flatMap(g=>g[1])){
    const wrap=document.createElement('label')
    wrap.textContent=label
    const field=fields[key]=document.createElement(Array.isArray(type)?'select':type==='textarea'?'textarea':'input')
    if(Array.isArray(type)){
      field.add(new Option('Select an option',''))
      type.forEach(v=>field.add(new Option(v,v)))
    }else if(type!=='textarea') field.type=type
    if(type==='number'){
      field.min=0
      field.max='999999999999'
      field.step=['bedrooms','bathrooms','parking'].includes(key)?1:0.01
      field.placeholder='0 if not applicable'
    }else if(type!=='tel') field.maxLength=250
    if(type==='tel') field.placeholder='e.g. 012 345 6789'
    if(key==='reason') field.placeholder='You can write “Private”'
    if(key==='remarks') field.placeholder='Write “None” if not applicable'
    field.required=true
    field.name=key
    field.oninput=()=>field.setCustomValidity('')
    wrap.append(field)
    form.querySelector('#questions').append(wrap)
  }
  fields.occupancy.onchange=()=>show(page,false)
  show(0,false)
}).catch(()=>step.textContent='Could not load the form. Please refresh this page.')
back.onclick=()=>show(page-1)
form.onsubmit=async e=>{
  e.preventDefault()
  if(submit.disabled) return
  for(const f of Object.values(fields)){
    if(f.disabled) continue
    if(!f.value.trim()) f.setCustomValidity('Please enter a value.')
    if(f.type==='tel' && (!/^\+?[\d ()-]+$/.test(f.value.trim()) || !/^\d{7,15}$/.test(f.value.replace(/\D/g,'')))) f.setCustomValidity('Enter a valid phone number with 7 to 15 digits.')
    if(!f.reportValidity()) return
  }
  if(page<groups.length-1) return show(page+1)
  const files=[...uploads.files]
  if(files.length>10 || files.some(f=>!f.size || f.size>10485760 || !uploads.accept.split(',').includes(f.type))){
    message.textContent='Choose up to 10 supported files, each nonempty and no larger than 10 MB.'
    return
  }
  const answers={website:form.elements.website.value,consent:consent.checked,files:files.map(f=>f.type)}
  for(const [k,f] of Object.entries(fields)){
    if(k!=='rent'||fields.occupancy.value==='Tenanted') answers[k]=f.value
  }
  submit.disabled=back.disabled=true
  message.textContent='Sending your enquiry…'
  try{
    const r=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(answers)})
    if(!r.ok) throw Error(r.status)
    form.hidden=true
    const {urls}=await r.json()
    message.textContent='Enquiry received. Uploading files…'
    const results=await Promise.allSettled(files.map(async(f,i)=>{
      if(!urls[i]) throw Error()
      const result=await fetch(urls[i],{method:'PUT',body:f,headers:{'Content-Type':f.type}})
      if(!result.ok) throw Error()
    }))
    const failed=results.filter(r=>r.status==='rejected').length
    message.textContent='Thank you. Your enquiry has been received.'+(failed?' '+failed+' file(s) could not be uploaded. Please share them when we contact you.':' Our team will review it and contact you.')
    form.reset()
    message.scrollIntoView({block:'center'})
  }catch(err){
    message.textContent=err.message==='429'?'Too many enquiries. Please try again in an hour.':'We couldn’t confirm receipt. Please check your connection and try again.'
    submit.disabled=back.disabled=false
  }
}
