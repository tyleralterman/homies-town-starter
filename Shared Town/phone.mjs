import {getCountries,getCountryCallingCode,parsePhoneNumberFromString} from 'libphonenumber-js/min'

export function countries(){
 const names=new Intl.DisplayNames(['en'],{type:'region'})
 return getCountries().map(id=>({id,name:names.of(id),prefix:'+'+getCountryCallingCode(id)})).sort((a,b)=>a.name.localeCompare(b.name))
}
export function numberInfo(value,country='US'){
 if(typeof value!=='string'||value.length>48||!getCountries().includes(country))return
 let n=value.replace(/[\s().-]/g,'').replace(/^00/,'+')
 if(getCountryCallingCode(country)==='1')n=n.replace(/^011/,'+')
 if(!/^\+?\d+$/.test(n))return
 const parsed=parsePhoneNumberFromString(n,{defaultCountry:country,extract:false})
 if(!parsed?.isPossible()||!/^\+[1-9]\d{7,14}$/.test(parsed.number))return
 return {number:parsed.number,display:parsed.formatInternational(),country:parsed.country,local:parsed.formatNational()}
}
export function digits(value,country){return numberInfo(value,country)?.number||''}
