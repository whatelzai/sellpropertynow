const labels={
  "name": "Full name",
  "email": "Email address",
  "phone": "Contact number",
  "agent": "Are you a property agent?",
  "address": "Full property address, including postcode",
  "type": "Property type",
  "age": "Property age (years)",
  "built": "Built-up area (sq ft)",
  "land": "Land size (sq ft)",
  "remarks": "Property features, e.g. corner lot or two storeys",
  "tenure": "Tenure",
  "title": "Individual or strata title issued?",
  "bumi": "Bumi lot?",
  "bedrooms": "Bedrooms",
  "bathrooms": "Bathrooms",
  "parking": "Parking spaces",
  "occupancy": "Occupancy",
  "rent": "Monthly rent (RM)",
  "furnishing": "Furnishing",
  "renovated": "Has the property been renovated?",
  "repairs": "Current condition",
  "value": "Estimated property value (RM)",
  "source": "Valuation source, e.g. agent, bank or own estimate",
  "maintenance": "Monthly maintenance fee (RM)",
  "loan": "Outstanding loan balance (RM)",
  "instalment": "Monthly instalment (RM)",
  "timeline": "When would you like to sell?",
  "listed": "Is it currently on the market?",
  "discount": "Would you consider a discounted offer?",
  "reason": "What’s prompting the sale?"
}
const $=id=>document.getElementById(id)
const node=(tag,text)=>{
  const el=document.createElement(tag)
  if(text!=null) el.textContent=text
  return el
}
let offset=0, request=0
async function api(params,body){
  const response=await fetch('/api/portal?'+new URLSearchParams(params),body?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }:{})
  if(response.status===401) location.replace('/')
  if(!response.ok) throw Error()
  return response.status===204?null:response.json()
}
function lead(row){
  const card=node('details'), summary=node('summary')
  const answers=row.answers
  const date=new Date(row.created_at).toLocaleString('en-MY',{timeZone:'Asia/Kuala_Lumpur',dateStyle:'medium',timeStyle:'short'})
  summary.append(node('b',answers.name||row.contact_details),node('span',row.property_location),node('span',row.pic+' · '+row.status),node('time',date))
  const controls=node('div')
  controls.className='controls'
  function choice(key,label){
    const field=$(key).cloneNode(true)
    field.removeAttribute('id')
    field.remove(0)
    field.value=row[key]
    const wrapper=node('label',label)
    wrapper.append(field)
    controls.append(wrapper)
    return field
  }
  const pic=choice('pic','Person in charge'), status=choice('status','Status')
  const save=node('button','Save changes'), result=node('span')
  result.setAttribute('role','status')
  save.onclick=async()=>{
    save.disabled=true
    try{
      await api({},{action:'manage',id:row.id,pic:pic.value,status:status.value})
      summary.children[2].textContent=pic.value+' · '+status.value
      result.textContent='Saved'
      if(($('pic').value && $('pic').value!==pic.value)||($('status').value && $('status').value!==status.value)) load()
    }catch{result.textContent='Could not save. Please retry.'}
    save.disabled=false
  }
  controls.append(save,result)
  const dl=node('dl')
  for(const [key,label] of Object.entries(labels)){
    if(answers[key]!=null) dl.append(node('dt',label),node('dd',answers[key]))
  }
  const files=node('div')
  card.ontoggle=async()=>{
    if(!card.open) return
    files.textContent='Checking attachments…'
    try{
      const links=await api({view:'files',id:row.id})
      files.textContent=links.length?'Downloads expire in five minutes. Reopen this lead for fresh links.':'No attachments'
      for(const link of links){
        const a=node('a','Download '+link.name)
        a.href=link.url
        a.target='_blank'
        a.rel='noopener noreferrer'
        files.append(a)
      }
    }catch{files.textContent='Could not load attachments. Reopen to retry.'}
  }
  card.append(summary,controls,dl,files)
  return card
}
async function load(start=0){
  const seq=++request
  offset=start
  $('total').textContent='Loading enquiries…'
  $('list').replaceChildren()
  $('pages').replaceChildren()
  try{
    const {data,count}=await api({view:'inbox',offset,pic:$('pic').value,status:$('status').value})
    if(seq!==request) return
    $('total').textContent=count?(offset+1)+'–'+(offset+data.length)+' of '+count+' · Newest first · Malaysia time':'No enquiries found.'
    $('list').append(...data.map(lead))
    for(const [label,target] of [['Previous',offset-20],['Next',offset+20]]){
      if(target<0 || target>=count) continue
      const button=node('button',label)
      button.onclick=()=>load(target)
      $('pages').append(button)
    }
  }catch{if(seq===request) $('total').textContent='Could not load enquiries. Please refresh.'}
}
$('refresh').onclick=$('pic').onchange=$('status').onchange=()=>load()
load()
