// The 100 destinations, ten levels each: Tirumala is number 50, levels 491 to 500.
// One line per destination, in order, so the line decides the levels:
//   name | landscape | light | landmark | building style | picture | presiding deity | flower | tree | animal | bird | skyline | four places
// landscape: a key of KITS in kit/biomes.js        building style: a key of STYLES in kit/sacred.js
// picture:   a deity id from data.js, or - when Japam has no picture of this deity (kit/devas.js then gives its sculpted murti)
// places:    keys of PLACES in kit/sacred.js, met near levels 2, 3, 7 and 8 of the destination
export const DESTINATIONS = `
Veda Bhoomi|kshetra|morning|yagna|vedic|-|Lord Brahma|lotus|banyan|deer|swan|plains|gurukul,pond,yajna,ashram
Upanishad Vanam|vana|forest|banyan|vedic|shiva|Lord Dakshinamurthy|jasmine|peepal|deer|peacock|forest|ashram,seats,pond,cave
Gita Kshetra|kshetra|gold|chariot|north|krishna|Lord Krishna|lotus|banyan|horse|peacock|plains|pond,steles,chariot,kund
Ramayana Path|vana|gold|mandapa|vedic|rama|Lord Rama|ashoka|sal|monkey|parrot|hills|falls,ashram,hillsteps,pond
Mahabharata Dham|kshetra|dusk|chariot|north|krishna|Lord Krishna|palash|banyan|horse|eagle|plains|pillars,chariot,steles,tents
Purana Lok|kamala|gold|mandapa|deva|narayana|Lord Vishnu|lotus|kalpavriksha|elephant|swan|sky|garden,pavilion,lotusthrone,falls
Dharma Sindhu|ghat|morning|mandapa|north|-|Lord Yama|lotus|peepal|deer|swan|river|steles,pavilion,kund,boats
Rishi Ashram|vana|forest|yagna|vedic|-|Sapta Rishis|jasmine|banyan|deer|peacock|forest|ashram,yajna,seats,ashram
Vedanga Grama|gokul|morning|mandapa|vedic|narayana|Lord Hayagriva|marigold|mango|cow|parrot|plains|gurukul,pond,village,library
Darshana Dham|giri|morning|mandapa|granite|shiva|Lord Shiva|datura|rudraksha|deer|peacock|granite|cave,falls,seats,shrine
Tapovan|alpine|snow|yagna|himal|shiva|Lord Shiva|brahmakamal|deodar|goat|monal|snow|falls,cave,seats,ashram
Badri Kshetra|himalaya|morning|badri|himal|narayana|Sri Badrinath|brahmakamal|birch|goat|monal|snow|hotspring,flags,ashram,falls
Kedar Dham|himalaya|gold|kedar|himal|shiva|Lord Shiva|brahmakamal|bhojpatra|muskdeer|monal|snow|nandi,cave,flags,glacier
Naimisharanya|vana|forest|yagna|vedic|narayana|Lord Vishnu|lotus|peepal|deer|peacock|forest|roundkund,ashram,seats,pond
Ayodhya Marg|ghat|gold|ayodhya|north|rama|Lord Rama|lotus|ashoka|cow|sarus|river|pavilion,haveli,shrine,boats
Mathura Mandal|ghat|morning|mandapa|braj|krishna|Lord Krishna|lotus|kadamba|cow|peacock|river|haveli,boats,market,shrine
Dwaraka Dweep|samudra|gold|dwarka|raj|krishna|Lord Krishna|lotus|coconut|dolphin|seagull|sea|boats,shrine,lighthouse,pavilion
Kashi Kshetra|ghat|dusk|kashi|north|shiva|Lord Shiva|datura|banyan|cow|pigeon|river|boats,corridor,haveli,shrine
Rameshwaram|samudra|morning|gopuram|tamil|shiva|Lord Ramanathaswamy|lotus|coconut|turtle|seagull|sea|wells,corridor,boats,corridor
Puri Dham|samudra|gold|deula|odisha|jagannath|Lord Jagannath|champa|coconut|elephant|seagull|sea|rath,boats,rath,rath
Haridwar Ghat|ghat|gold|deepam|north|-|Goddess Ganga|lotus|peepal|gangesdolphin|kingfisher|hills|boats,shrine,pavilion,flags
Ujjain Nagari|nagara|dusk|shikhara|north|shiva|Mahakaleshwar|datura|banyan|cow|peacock|river|kund,corridor,nandi,shrine
Kanchipuram|dravida|gold|gopuram|tamil|shakthi|Sri Kamakshi Amman|lotus|mango|elephant|parrot|plains|kund,corridor,pavilion,gopuram
Srirangam|dravida|morning|gopuram|tamil|narayana|Sri Ranganathaswamy|lotus|coconut|cow|parrot|river|gopuram,corridor,garden,gopuram
Tirupati Kshetra|dravida|gold|gopuram|tamil|narayana|Sri Govindaraja Swamy|jasmine|neem|monkey|peacock|seven|kund,market,corridor,haveli
Sabarimala|vana|dusk|sabari|kerala|ayyappan|Lord Ayyappa|kanakambaram|teak|elephant|hornbill|green|bamboo,falls,hillsteps,pond
Guruvayur|kerala|morning|kerala|kerala|krishna|Sri Guruvayurappan|tulasi|coconut|elephant|peacock|green|nalukettu,kund,nalukettu,deepam
Chidambaram|dravida|night|gopuram|tamil|shiva|Lord Nataraja|lotus|tillai|deer|peacock|plains|kund,dance,corridor,gopuram
Madurai Meenakshi|dravida|dusk|gopuram|tamil|shakthi|Goddess Meenakshi|jasmine|kadamba|elephant|parrot|plains|market,gopuram,kund,gopuram
Thanjavur|dravida|gold|brihad|tamil|shiva|Lord Brihadeeswara|lotus|coconut|cow|egret|plains|paddy,nandi,paddy,corridor
Sringeri|vana|morning|vidya|kerala|saraswati|Sri Sharadamba|lotus|areca|elephant|kingfisher|green|bridge,falls,pavilion,pond
Vemulawada|nagara|gold|rajanna|granite|shiva|Sri Raja Rajeshwara Swamy|jasmine|neem|cow|pigeon|granite|kund,nandi,corridor,market
Jyotir Math|alpine|snow|mandapa|himal|narasimha|Sri Narasimha|brahmakamal|deodar|goat|monal|snow|monastery,falls,flags,cave
Govardhan|gokul|noon|giriraj|braj|krishna|Sri Krishna, Giriraj|lotus|kadamba|cow|peacock|lowhills|kund,flags,cowshed,pond
Vrindavan|yamuna|gold|banyan|braj|krishna|Sri Radha Krishna|jasmine|kadamba|cow|peacock|river|garden,shrine,boats,pavilion
Gokul|yamuna|morning|mandapa|braj|krishna|Sri Krishna, Gopal|lotus|kadamba|cow|peacock|river|cowshed,pots,village,boats
Nanda Gram|gokul|noon|mandapa|braj|krishna|Nanda Baba and Sri Krishna|jasmine|banyan|cow|peacock|lowhills|village,pond,cowshed,pots
Vraja Bhoomi|yamuna|gold|banyan|braj|krishna|Sri Radha Krishna|lotus|tamala|cow|peacock|forest|village,garden,ashram,pond
Braj Mandal|gokul|dusk|mandapa|braj|krishna|Sri Radha Krishna|champa|mango|cow|parrot|plains|pond,village,garden,cowshed
Nathdwara|maru|gold|haveli|raj|krishna|Sri Shrinathji|lotus|neem|cow|peacock|aravalli|haveli,pond,cowshed,haveli
Pushkar|maru|morning|shikhara|raj|-|Lord Brahma|lotus|khejri|camel|peacock|aravalli|bigkund,chhatris,tents,haveli
Nashik Kumbh|ghat|gold|trimbak|basalt|shiva|Lord Trimbakeshwar|datura|banyan|monkey|kingfisher|green|boats,shrine,falls,kund
Prayagraj|sangam|morning|deepam|north|narayana|Triveni Sangam, Lord Vishnu|lotus|banyan|gangesdolphin|sarus|river|tents,boats,flags,tents
Gangotri|himalaya|snow|gangotri|himal|-|Goddess Ganga|brahmakamal|birch|goat|monal|snow|glacier,falls,flags,ashram
Yamunotri|himalaya|morning|badri|himal|-|Goddess Yamuna|brahmakamal|birch|goat|monal|snow|hotspring,falls,hillsteps,flags
Kedarnath|himalaya|snow|kedar|himal|shiva|Sri Kedarnath|brahmakamal|bhojpatra|muskdeer|monal|snow|nandi,falls,ashram,flags
Badrinath|himalaya|gold|badri|himal|narayana|Sri Badrinarayan|brahmakamal|birch|goat|monal|snow|hotspring,village,flags,falls
Amarnath|himalaya|indigo|icecave|himal|shiva|Lord Shiva|brahmakamal|birch|goat|monal|snow|glacier,tents,glacier,flags
Vaishno Devi|alpine|dusk|devicave|himal|durga|Mata Vaishno Devi|lotus|deodar|monkey|monal|snow|hillsteps,shrine,viewpoint,flags
Tirumala|seshadri|morning|gopuram|tamil|venkateswara|Sri Venkateswara Swamy|jasmine|redsanders|spotteddeer|peacock|seven|falls,ghatroad,anandanilayam,viewpoint
Rishikesh|ghat|forest|deepam|north|shiva|Lord Shiva|lotus|sal|monkey|kingfisher|hills|bridge,ashram,rafts,seats
Kondagattu|giri|gold|hilltemple|granite|hanuman|Sri Anjaneya Swamy|jasmine|banyan|monkey|peacock|granite|hillsteps,boulders,viewpoint,cave
Yadadri|giri|morning|gopuram|granite|narasimha|Sri Lakshmi Narasimha Swamy|lotus|neem|monkey|peacock|granite|garden,narasimhacave,pavilion,hillsteps
Manasa Sarovar|plateau|snow|cairn|himal|shiva|Lord Shiva and Goddess Parvati|brahmakamal|juniper|yak|goose|kailash|flags,cairn,tents,flags
Kailash Marg|himalaya|indigo|crystal|himal|shiva|Lord Shiva|brahmakamal|juniper|yak|snowcock|kailash|flags,glacier,cairn,hillsteps
Char Dham|alpine|morning|badri|himal|narayana|Vishnu, Shiva, Ganga and Yamuna|brahmakamal|deodar|goat|monal|snow|kedarsmall,falls,shrine,hotspring
Sapta Puri|nagara|gold|mandapa|north|narayana|Lord Vishnu|lotus|peepal|cow|peacock|river|sevenshrines,kund,gopuram,garden
Dwadash Jyotirling|giri|indigo|deepam|basalt|shiva|Lord Shiva|datura|bilva|nandi|peacock|hills|sixlingas,falls,sixlingas,kund
Panch Kedar|alpine|dusk|kedar|himal|shiva|Lord Shiva|brahmakamal|bhojpatra|muskdeer|monal|snow|falls,kedarsmall,nandi,kedarsmall
Panch Badri|alpine|morning|badri|himal|narayana|Lord Vishnu|brahmakamal|birch|goat|monal|snow|shrine,falls,flags,shrine
Sapta Rishi|deva|indigo|yagna|vedic|-|Seven Great Rishis|lotus|banyan|deer|swan|sky|seats,ashram,falls,pond
Nava Graha|deva|night|yantra|deva|-|Nine Planetary Deities|lotus|peepal|horse|peacock|sky|planets,pond,mandala,steles
Ashta Dikpalaka|deva|dusk|guardians|deva|-|Eight Directional Guardians|champa|kalpavriksha|elephant|garuda|sky|pavilion,pond,guardians,falls
Loka Palaka|deva|gold|mandapa|deva|-|Guardians of the Worlds|lotus|kalpavriksha|elephant|garuda|sky|goldgate,falls,garden,pavilion
Deva Lok|deva|deva|gopuram|deva|-|Lord Indra|parijata|kalpavriksha|airavata|peacock|sky|palace,garden,falls,pavilion
Pitru Lok|deva|indigo|deepam|deva|-|Pitru Devatas|lotus|banyan|cow|swan|sky|garden,steles,pond,pavilion
Bhu Lok|kshetra|noon|banyan|vedic|lakshmi|Bhudevi|lotus|banyan|elephant|peacock|hills|paddy,falls,pond,village
Bhuvar Lok|deva|morning|mandapa|deva|-|Vayu Deva|lotus|kalpavriksha|deer|eagle|sky|flags,garden,pillars,pavilion
Swarga Lok|deva|deva|chariot|deva|-|Lord Indra|parijata|kalpavriksha|airavata|swan|sky|palace,pond,falls,goldgate
Satya Lok|deva|gold|lotusthrone|deva|-|Lord Brahma|lotus|kalpavriksha|swan|hamsa|sky|palace,pond,lotusthrone,garden
Sanatana Dhara|yamuna|morning|mandapa|north|narayana|Lord Vishnu|lotus|peepal|cow|peacock|river|shrine,boats,village,falls
Vedic Path|vana|gold|yagna|vedic|-|Lord Agni|palash|peepal|deer|peacock|forest|yajna,gurukul,yajna,ashram
Shruti Marg|vana|morning|deepam|vedic|saraswati|Goddess Saraswati|lotus|banyan|deer|swan|forest|library,pond,gurukul,pond
Smriti Van|vana|forest|banyan|granite|ganesh|Lord Ganesha|jasmine|mango|squirrel|parrot|forest|steles,library,pond,steles
Shastra Gram|gokul|gold|mandapa|vedic|narayana|Lord Hayagriva|marigold|neem|cow|peacock|plains|gurukul,library,pond,village
Mantra Bhoomi|kamala|dusk|yantra|north|-|Goddess Gayatri|lotus|peepal|deer|swan|hills|yajna,seats,garden,pavilion
Yantra Kshetra|kshetra|noon|yantra|granite|ganesh|Sri Ganesha, Sri Chakra|lotus|bilva|elephant|peacock|lowhills|mandala,pond,mandala,garden
Tantra Dham|shakti|shakti|yagna|shakta|shakthi|Goddess Tripura Sundari|hibiscus|neem|lion|peacock|red|garden,shrine,pond,yajna
Jnana Vana|vana|gold|deepam|vedic|shiva|Lord Dakshinamurthy|jasmine|banyan|deer|owl|forest|gurukul,falls,seats,pavilion
Bhakti Path|kamala|gold|mandapa|braj|krishna|Sri Radha Krishna|tulasi|kadamba|cow|peacock|plains|garden,shrine,garden,pavilion
Karma Kshetra|kshetra|dusk|chariot|vedic|krishna|Lord Krishna|lotus|mango|ox|peacock|plains|paddy,village,pond,paddy
Raja Yoga|alpine|gold|yantra|himal|shiva|Lord Shiva, Patanjali|brahmakamal|deodar|goat|eagle|snow|cave,falls,seats,hillsteps
Gyan Yoga|vana|dusk|yantra|vedic|shiva|Lord Dakshinamurthy|jasmine|banyan|deer|swan|forest|gurukul,pond,steles,seats
Bhakti Yoga|gokul|dusk|deepam|braj|krishna|Sri Krishna|tulasi|kadamba|cow|peacock|plains|garden,cowshed,shrine,pond
Karma Yoga|kshetra|morning|mandapa|vedic|hanuman|Lord Hanuman|hibiscus|neem|monkey|parrot|hills|village,paddy,shrine,pond
Hatha Yoga|alpine|morning|yantra|himal|shiva|Lord Shiva, Adiyogi|brahmakamal|pine|goat|monal|snow|seats,cave,falls,viewpoint
Kundalini Dham|shakti|shakti|yantra|shakta|shakthi|Goddess Adi Parashakti|hibiscus|rudraksha|serpent|peacock|red|nagas,mandala,pond,nagas
Chakra Kshetra|shakti|night|yantra|shakta|shiva|Lord Shiva and Shakti|lotus|peepal|deer|peacock|hills|mandala,pond,mandala,seats
Nadi Vanam|vana|forest|deepam|vedic|narayana|Lord Dhanvantari|tulasi|amla|deer|parrot|forest|herbs,pond,herbs,falls
Prana Lok|alpine|noon|mandapa|himal|-|Vayu Deva|jasmine|bamboo|deer|eagle|hills|viewpoint,falls,flags,bamboo
Omkara Bhoomi|giri|dusk|omrock|basalt|shiva|Lord Shiva|datura|rudraksha|nandi|peacock|hills|cave,falls,seats,omrock
Pranava Kshetra|dravida|dusk|mandapa|tamil|ganesh|Lord Ganesha|redhibiscus|mango|elephant|parrot|lowhills|garden,pond,pavilion,steles
Gayatri Dham|kamala|morning|yagna|north|-|Goddess Gayatri|lotus|peepal|deer|swan|hills|yajna,garden,seats,pavilion
Savitri Marg|maru|gold|deepam|raj|-|Goddess Savitri|champa|khejri|camel|peacock|aravalli|hillsteps,chhatris,shrine,viewpoint
Saraswati Van|kamala|snow|mandapa|north|saraswati|Goddess Saraswati|whitelotus|banyan|deer|swan|forest|library,pavilion,library,seats
Lakshmi Kshetra|kamala|gold|gopuram|deva|lakshmi|Goddess Lakshmi|lotus|mango|elephant|swan|plains|anandanilayam,garden,lotusthrone,pavilion
Parvati Dham|alpine|dusk|mandapa|himal|shakthi|Goddess Parvati|brahmakamal|deodar|goat|monal|snow|garden,falls,cave,pond
Durga Marg|giri|shakti|hilltemple|shakta|durga|Goddess Durga|hibiscus|sal|lion|peacock|hills|hillsteps,falls,shrine,cave
Kali Kshetra|kaliforest|night|yagna|shakta|shakthi|Goddess Kali|redhibiscus|banyan|tiger|owl|forest|shrine,cave,steles,shrine
Shakti Peeth|shakti|shakti|shikhara|shakta|shakthi|Adi Parashakti|lotus|bilva|lion|peacock|red|pond,palace,garden,lotusthrone
`.trim().split('\n').map((line, i) => {
  const [name, biome, light, landmark, style, art, deity, flower, tree, animal, bird, vista, places] = line.split('|');
  return { id: i + 1, name, biome, light, landmark, style, art: art === '-' ? null : art, deity, flower, tree, animal, bird, vista, places: places.split(',') };
});

/** Where the road leads after the hundredth destination. It has no levels and is not counted among the hundred; see runtime/kit/salokyam.js. */
/** music: a file in assets/audio, played in Salokyam and nowhere else. Empty: no music. */
export const SALOKYAM = { id: 101, name: 'Salokyam', music: 'beneath_the_unseen_throne.m4a', biome: 'deva', light: 'salokyam', style: 'deva', art: null, deity: '', flower: 'lotus', tree: 'kalpavriksha', bird: 'swan', vista: 'sky', places: [] };
