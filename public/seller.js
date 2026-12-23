const form=document.querySelector('#seller')
const step=form.querySelector('#step')
const submit=form.querySelector('.button')
const back=form.querySelector('[type=button]')
const last=form.querySelector('#last')
const uploads=form.querySelector('[type=file]')
const consent=form.querySelector('[type=checkbox]')
const message=document.querySelector('#message')
const malay=document.documentElement.lang==='ms-MY'
let page=0, groups=[], copy={}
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
  const title=groups[page][0]
  step.textContent=copy.steps?.[title]??title
  for(const [i,[,items]] of groups.entries()){
    for(const [key] of items){
      const field=fields[key]
      field.disabled=page!==i || (key==='rent' && fields.occupancy.value!=='Tenanted')
      field.parentElement.hidden=field.disabled
    }
  }
  back.hidden=!page
  last.hidden=consent.disabled=uploads.disabled=!final
  submit.textContent=final?(copy.send??'Send enquiry'):(copy.next??'Continue →')
  submit.disabled=false
  message.textContent=''
  updateProgress()
  if(focus) step.focus()
}
Promise.all([
  fetch('/questions.json').then(r=>r.json()),
  malay?fetch('/ms/labels.json').then(r=>r.json()):{}
]).then(([data,labels])=>{
  groups=data
  copy=labels
  for(const [key,label,type] of groups.flatMap(g=>g[1])){
    const wrap=document.createElement('label')
    wrap.textContent=copy.fields?.[key]??label
    const field=fields[key]=document.createElement(Array.isArray(type)?'select':type==='textarea'?'textarea':'input')
    if(Array.isArray(type)){
      field.add(new Option(copy.select??'Select an option',''))
      for(const value of type){
        const text=value==='Condominium / serviced apartment'?'Condo / serviced apartment':value
        field.add(new Option(copy.choices?.[value]??text,value))
      }
    }else if(type!=='textarea') field.type=type
    if(type==='number'){
      field.min=0
      field.max='999999999999'
      const wholeNumber=['bedrooms','bathrooms','parking'].includes(key)
      field.step=wholeNumber?1:0.01
      field.inputMode=wholeNumber?'numeric':'decimal'
      field.placeholder=copy.zero??'0 if not applicable'
    }else if(type!=='tel') field.maxLength=250
    if(key==='name') field.autocomplete='name'
    if(type==='email'){
      field.autocomplete='email'
      field.pattern=String.raw`[^@\s]+@[^@\s]+\.[^@\s]+`
    }
    if(type==='tel'){
      field.autocomplete='tel'
      field.placeholder=copy.phoneExample??'e.g. 012 345 6789'
    }
    if(key==='reason') field.placeholder=copy.reasonHint??'Enter “Private” if you prefer not to say'
    if(key==='remarks') field.placeholder=copy.remarksHint??'Enter “None” if not applicable'
    field.required=true
    field.name=key
    field.oninput=()=>field.setCustomValidity('')
    field.oninvalid=()=>{
      if(field.validity.customError) return
      if(field.validity.valueMissing && copy.required) field.setCustomValidity(copy.required)
      else if(field.validity.patternMismatch || field.validity.typeMismatch) field.setCustomValidity(copy.emailError??'Enter a complete email address, such as name@example.com.')
      else if(type==='number' && copy.numberError) field.setCustomValidity(copy.numberError)
    }
    wrap.append(field)
    form.querySelector('#questions').append(wrap)
  }
  if(copy.consentError){
    consent.oninvalid=()=>consent.setCustomValidity(copy.consentError)
    consent.oninput=()=>consent.setCustomValidity('')
  }
  fields.occupancy.onchange=()=>show(page,false)
  show(0,false)
}).catch(()=>step.textContent=malay?'Borang gagal dimuatkan. Sila muat semula halaman ini.':'We couldn’t load the form. Please refresh the page to try again.')
back.onclick=()=>show(page-1)
form.onsubmit=async e=>{
  e.preventDefault()
  if(submit.disabled) return
  for(const f of Object.values(fields)){
    if(f.disabled) continue
    if(!f.value.trim()) f.setCustomValidity(copy.required??'Please enter a value.')
    if(f.type==='tel' && (!/^\+?[\d ()-]+$/.test(f.value.trim()) || !/^\d{7,15}$/.test(f.value.replace(/\D/g,'')))) f.setCustomValidity(copy.phoneError??'Enter a valid phone number with 7 to 15 digits.')
    if(!f.reportValidity()) return
  }
  if(page<groups.length-1) return show(page+1)
  const files=[...uploads.files]
  if(files.length>10 || files.some(f=>!f.size || f.size>10485760 || !uploads.accept.split(',').includes(f.type))){
    message.textContent=copy.filesError??'Choose up to 10 JPG, PNG, WebP or PDF files. Remove any empty files or files over 10 MB.'
    return
  }
  const answers={website:form.elements.website.value,consent:consent.checked,files:files.map(f=>f.type)}
  for(const [k,f] of Object.entries(fields)){
    if(k!=='rent'||fields.occupancy.value==='Tenanted') answers[k]=f.value
  }
  submit.disabled=back.disabled=true
  message.textContent=copy.sending??'Sending your enquiry…'
  try{
    const r=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(answers)})
    if(!r.ok) throw Error(r.status)
    form.hidden=true
    const {urls}=await r.json()
    if(files.length) message.textContent=copy.uploading??'We received your enquiry. Uploading your files…'
    const results=await Promise.allSettled(files.map(async(f,i)=>{
      if(!urls[i]) throw Error()
      const result=await fetch(urls[i],{method:'PUT',body:f,headers:{'Content-Type':f.type}})
      if(!result.ok) throw Error()
    }))
    const failed=results.filter(r=>r.status==='rejected').length
    message.textContent=copy.received??'Thank you. Our team will review your enquiry and contact you.'
    if(failed){
      const note=failed===1
        ?'One file didn’t upload. Please share it when we contact you.'
        :`${failed} files didn’t upload. Please share them when we contact you.`
      message.textContent+=' '+(copy.failedFiles?.replace('{count}',failed)??note)
    }
    form.reset()
    message.scrollIntoView({block:'center'})
  }catch(err){
    message.textContent=err.message==='429'
      ?copy.rateError??'Too many enquiries. Please try again in an hour.'
      :copy.networkError??'We couldn’t confirm receipt. Please check your connection and try again.'
    submit.disabled=back.disabled=false
  }
}
