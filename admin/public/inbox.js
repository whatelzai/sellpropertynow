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
function received(row){
  return new Date(row.created_at).toLocaleString('en-MY',{timeZone:'Asia/Kuala_Lumpur',dateStyle:'medium',timeStyle:'short'})
}
function lead(row,index){
  const tr=node('tr')
  const answers=row.answers
  const date=received(row)
  const open=node('button',answers.name||row.contact_details)
  const seller=node('th')
  seller.scope='row'
  seller.append(open)
  tr.append(node('td',offset+index+1),seller)
  for(const value of [row.pic,row.status,row.contact_details,row.property_location,date,row.preferred_timeline,answers.value,answers.email]){
    tr.append(node('td',value??'—'))
  }
  tr.children[3].dataset.state=row.status
  tr.children[5].title=row.property_location
  if(answers.value) tr.children[8].textContent=Number(answers.value).toLocaleString('en-MY')
  tr.onclick=()=>showDetail(row,open.textContent)
  return tr
}
function showDetail(row,name){
  const answers=row.answers
  $('seller').textContent=name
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
      result.textContent='Saved'
      if(current==='overview') counts()
      else refreshNotifications()
      if(current!=='settings') load(offset)
    }catch{result.textContent='Could not save. Please retry.'}
    save.disabled=false
  }
  controls.append(save,result)
  const dl=node('dl')
  for(const [key,label] of Object.entries(labels)){
    if(answers[key]!=null) dl.append(node('dt',label),node('dd',answers[key]))
  }
  const files=node('div')
  async function attachments(){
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
  $('record').replaceChildren(controls,dl,files)
  $('detail').showModal()
  $('detail').scrollTop=0
  attachments()
}
async function load(start=0){
  const seq=++request
  const overview=current==='overview'
  offset=start
  $('empty').hidden=true
  $('total').textContent='Loading enquiries…'
  $('list').replaceChildren()
  $('pages').replaceChildren()
  try{
    const {data,count}=await api({view:'inbox',offset,search:overview?'':$('search').value.trim(),pic:overview?'':$('pic').value,status:overview?'':$('status').value})
    if(seq!==request) return
    if(count && offset>=count) return load(0)
    const visible=overview?data.slice(0,5):data
    const filtered=!overview && !!($('pic').value||$('status').value||$('search').value.trim())
    $('empty').hidden=!!count
    $('emptyTitle').textContent=filtered?'No matching leads':'No seller enquiries yet'
    $('hint').textContent=filtered?'Try a different name, address or filter.':'Share the enquiry form with a seller. Their answers will appear here.'
    $('clear').hidden=!filtered
    $('preview').hidden=filtered
    $('total').textContent=count?(overview?'Latest '+visible.length+' of '+count:(offset+1)+'–'+(offset+visible.length)+' of '+count)+' · Select a seller to review their enquiry.':''
    $('list').append(...visible.map(lead))
    if(overview) return
    for(const [label,target] of [['Previous',offset-20],['Next',offset+20]]){
      if(target<0 || target>=count) continue
      const button=node('button',label)
      button.onclick=()=>load(target)
      $('pages').append(button)
    }
  }catch{if(seq===request) $('total').textContent='Could not load enquiries. Please refresh.'}
}
$('refresh').onclick=()=>{load();refreshNotifications()}
$('pic').onchange=$('status').onchange=()=>load()
let timer
$('search').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(current==='leads') load()},280)}
$('clear').onclick=()=>{ $('pic').value=$('status').value=$('search').value='';load() }
let copied
$('share').onclick=async()=>{
  const url=$('preview').href
  try{
    await navigator.clipboard.writeText(url)
    const label=$('share').querySelector('span')
    label.textContent='Link copied'
    clearTimeout(copied)
    copied=setTimeout(()=>label.textContent='Copy form link',1800)
  }catch{window.prompt('Copy the enquiry form link',url)}
}
let current
// The badge is the team's New queue, independent of the current sheet filters.
const bell=$('notifications'), notifications=$('notification-panel'), items=$('notification-list')
let badgeRequest=0, previewRequest=0
function showBadge(count){
  const badge=$('notification-count')
  badge.hidden=!count
  badge.textContent=count>99?'99+':String(count)
  bell.title=count==null?'Notifications':'Notifications, '+count+' new '+(count===1?'lead':'leads')
  bell.setAttribute('aria-label',bell.title)
}
async function refreshNotifications(){
  if(document.hidden) return
  const seq=++badgeRequest
  try{
    const {count}=await api({view:'new-count'})
    if(seq===badgeRequest) showBadge(count)
  }catch{if(seq===badgeRequest) showBadge(null)}
}
async function previewNew(){
  const seq=++previewRequest
  items.textContent='Loading new leads…'
  try{
    const {data,count}=await api({view:'inbox',status:'New',preview:1})
    if(seq!==previewRequest) return
    ++badgeRequest
    showBadge(count)
    items.replaceChildren()
    if(!count) items.textContent='No new leads right now.'
    for(const row of data.slice(0,5)){
      const name=row.answers.name||row.contact_details
      const item=node('button')
      item.append(node('b',name),node('small',row.pic+' · '+received(row)+' MYT'))
      item.onclick=()=>{
        notifications.hidePopover()
        bell.focus()
        showDetail(row,name)
      }
      items.append(item)
    }
  }catch{
    if(seq!==previewRequest) return
    const retry=node('button','Could not load leads. Try again')
    retry.onclick=previewNew
    items.replaceChildren(retry)
  }
}
function viewNew(){
  notifications.hidePopover?.()
  $('pic').value=$('search').value=''
  $('status').value='New'
  if(current==='leads') load()
  else location.hash='leads'
}
$('view-new').onclick=viewNew
if(notifications.showPopover){
  notifications.ontoggle=event=>{
    if(event.newState==='open') previewNew()
    else {++previewRequest;items.replaceChildren()}
  }
}else{
  notifications.hidden=true
  bell.onclick=viewNew
}
setInterval(refreshNotifications,60000)
document.addEventListener('visibilitychange',refreshNotifications)
async function counts(){
  const panel=$('counts')
  const seq=++badgeRequest
  panel.textContent='Loading…'
  try{
    const values=await api({view:'counts'})
    if(seq===badgeRequest) showBadge(values[0])
    panel.replaceChildren()
    const statuses=Array.from($('status').options,o=>o.value)
    const numbers=[values.reduce((a,b)=>a+b,0),...values]
    statuses.forEach((value,i)=>{
      const link=node('a',value||'All leads')
      link.href='#leads'
      link.append(node('b',numbers[i]))
      link.onclick=()=>{$('pic').value='';$('status').value=value}
      panel.append(link)
    })
  }catch{
    if(seq===badgeRequest) showBadge(null)
    panel.textContent='Could not load counts. Refresh to retry.'
  }
}
function navigate(){
  const hash=location.hash.slice(1)
  current=['leads','settings'].includes(hash)?hash:'overview'
  $('share').hidden=current==='settings'
  $('crumb').textContent=$('title').textContent=current[0].toUpperCase()+current.slice(1)
  document.title=$('title').textContent+' | SellPropertyNow'
  for(const a of document.querySelectorAll('aside a')) {
    if(a.hash==='#'+current) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  $('overview').hidden=current!=='overview'
  $('settings').hidden=current!=='settings'
  $('filters').hidden=current!=='leads'
  $('sheet').hidden=current==='settings'
  $('detail').close()
  notifications.hidePopover?.()
  if(current==='overview'){
    $('search').value=$('pic').value=$('status').value=''
    counts()
  }else refreshNotifications()
  if(current!=='settings') load()
  window.scrollTo(0,0)
}
$('close').onclick=()=>$('detail').close()
const density=document.querySelectorAll('input[name=density]')
function spacing(value){
  $('sheet').classList.toggle('compact',value==='compact')
  for(const input of density) input.checked=input.value===value
}
try{spacing(localStorage.getItem('spacing')==='compact'?'compact':'normal')}catch{}
for(const input of density) input.onchange=()=>{
  spacing(input.value)
  try{localStorage.setItem('spacing',input.value)}catch{}
}
window.onhashchange=navigate
navigate()
