// The original's own tables for turning what someone is into what they do in
// town. Copied word for word from the original, so both towns decide alike.
// Used in three places: the private importer, the page, and the tests.
const practiceRules={
 rowing:/\b(rowing|rower|sculling|crew rowing)\b/i,fishing:/\b(fishing|angling)\b/i,boating:/\b(boating|sailing|canoeing|kayaking|water sports)\b/i,
 space:/\b(rockets?|rocketry|aerospace|astronautics|space flight|spaceflight|space exploration|space travel)\b/i,
 choir:/\b(choir|choral|chorus|chorister|a cappella)\b/i,voice:/singing|vocalist|singer|songwrit/i,
 conductor:/choral director|choir director|conducting|conductor/i,
 keys:/piano|keyboard|synth|electronic music/i,decks:/\bdj(ing)?\b|music production|mixing music/i,
 lab:/\b(ai|robotics|tech|technology|coding|programming|engineering|software)\b/i,
 sketch:/illustrat|drawing|sketch|cartoon|painting/i,
 move:/yoga|stretching/i,still:/meditat|contemplation|breathwork/i,
 camera:/film|cinema|photograph|animation|movies/i,
 table:/magic.? the gathering|\bmtg\b|tabletop|card game|board game|chess/i,
 arcade:/video game|game design|gaming|computer games?|lan part/i,
 host:/hosting|community building|community design|event planning/i,
 cook:/food|cooking|baking|chef|shared meal/i,
 teach:/education|teaching|pedagogy|curriculum/i,
 grow:/garden|horticultur|botan|permaculture|planting/i,
 puppet:/puppet/i,clown:/clown|circus/i
}
const collabRules={
 play:/theat(re|er)|acting|playwrit|playwright|puppet|improv comedy|performing arts|clown/i,
 theory:/psycholog|psychoanaly|cognitive science|psychotherap|internal family systems/i,
 song:/music|choir|choral|singing|songwrit|guitar|compos(er|ing)|piano/i,
 dance:/danc|butoh|5.?rhythms|tango|contact improv|gaga/i,
 mural:/paint|illustrat|visual art|drawing|mural/i,
 book:/\bwrit|poet|literature|author|fiction/i,
 garden:/garden|horticultur|botany|permaculture/i,
 film:/filmmak|cinema|film direct|movies|animation/i
}
const venueRules={
 stage:/theat(er|re)|acting|actor|actress|playwright|performance art|lighting design|puppet|clown/i,
 circus:/clown/i,music:/music|singer|singing|choir|guitar|violin|rapper|choral|bassist/i,
 film:/film|movies|cinema|video (editing|production|director)/i,
 studio:/^art(ist)?$|illustrat|visual arts|photo|painting|craft|graphic design/i,
 technology:/\bAI\b|engineer|technology|technologist|software|coding|programming|machine learning|data science/i,
 school:/teach|curriculum|education|professor|instructor/i,hosting:/host|community (builder|building|organi)|event planning/i,
 garden:/\bgarden|ecology|nature|forest|hiking|birding|wildlife|botan|outdoors/i,
 dream:/experiment|invention|worldbuilding|making games|game design/i}
const themeRules={
 books:/thistledown|book|writer|writing|poetry|novel|author|fiction|literature|reading|screenwrit/i,
 music:/music|piano|singing|concert|guitar|drum|songwrit|jazz|karaoke/i,
 movement:/5rhy|five rhythms|dance|dancing|butoh|gaga|rhythms|tango|contact improv|salsa|zouk/i,
 places:/hollyhock|community design|urbanism|co.living|housing|hosting|architecture/i,
 wonder:/reiki|energy work|meditat|spiritual|consciousness|breathwork|prayer|contemplation|yoga/i,
 play:/games|game design|magic: the gathering|mtg|role.play|tabletop|chess/i,
 building:/software|programming|technology|^tech$|robotics|\bai\b|coding|engineer|experiments/i,
 colour:/drawing|painting|visual art|fashion|illustrat|sculpture|graphic design|photograph/i,
 food:/cooking|baking|coffee|food|tea ceremony|shared meals|supper|picnic/i,
 wild:/outdoors|hiking|garden|plant|nature|camping|bird|ecology|forest/i,
 ideas:/research|science|philosophy|mathematics|teaching|university|history|astronomy/i
}
const dreamRules={books:/book|writ|novel|poem|library/i,colour:/paint|art |film|studio/i,music:/music|sing|band|concert/i,movement:/danc|ballet|theatre/i,wild:/garden|animal|nature|forest|farm/i,wonder:/meditat|temple|spirit/i,food:/bakery|restaurant|food|cook/i,places:/community|house|village|school/i,ideas:/science|teach|space/i}
const playfulRule=/^(mischievous|silly|goofy|impish|playful|whimsical)$/i,gamerRule=/games?|gaming|magic.*gathering|video game/i,performerRule=/making music|musician|singing|songwrit|piano|guitar|drums/i
const ruleMatches=(rules,words)=>Object.keys(rules).filter(k=>words.some(t=>rules[k].test(t)))
