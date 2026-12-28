-- 0003_seed_verified_madurai_civic.sql
-- Verified Civic Categories, Subcategories, Official Authorities (Verified 2026-12-28),
-- Routing Rules & Madurai Location Directory (unverified ward numbers intentionally kept NULL)

-- 1. 8 Civic Problem Categories
INSERT INTO public.complaint_categories (id, code, name_en, name_ta, description_en, description_ta, icon_name, sort_order)
VALUES
  ('roads', 'ROADS', 'Roads & Transportation', 'சாலைகள் மற்றும் போக்குவரத்து', 'Potholes, footpath damage, encroachments, blocked roads and signals', 'சாலையில் குழிகள், நடைபாதை சேதம், ஆக்கிரமிப்பு மற்றும் சிக்னல் பிரச்சனைகள்', 'road', 1),
  ('water', 'WATER', 'Water Supply', 'குடிநீர் விநியோகம்', 'No water, irregular supply, leaking pipes and contamination', 'குடிநீர் தட்டுப்பாடு, குழாய் கசிவு மற்றும் நீர் மாசுபாடு', 'droplet', 2),
  ('drainage', 'DRAINAGE', 'Drainage & Sewage', 'வடிகால் மற்றும் கழிவுநீர்', 'Blocked drains, sewage overflow, open manholes and stormwater blockage', 'வடிகால் அடைப்பு, கழிவுநீர் வழிதல் மற்றும் திறந்த ஆள்நுழைவு குழிகள்', 'waves', 3),
  ('garbage', 'GARBAGE', 'Garbage & Sanitation', 'குப்பை மற்றும் சுகாதாரம்', 'Uncollected waste, illegal dumping, overflowing bins and public toilets', 'குப்பை அள்ளாதது, சட்டவிரோத கொட்டல் மற்றும் பொது கழிவறை பராமரிப்பு', 'trash-2', 4),
  ('streetlights', 'STREETLIGHTS', 'Streetlights & Public Lighting', 'தெருவிளக்குகள்', 'Non-working streetlights, damaged poles and dark streets', 'எரியாத தெருவிளக்குகள், சேதமடைந்த கம்பங்கள் மற்றும் இருண்ட தெருக்கள்', 'lightbulb', 5),
  ('electricity', 'ELECTRICITY', 'Public Electricity Infrastructure', 'பொது மின்சார கட்டமைப்பு', 'Damaged transformers, exposed wires and broken EB utility poles', 'சேதமடைந்த மின்மாற்றிகள், திறந்த மின்கம்பிகள் மற்றும் மின் கம்பங்கள்', 'zap', 6),
  ('safety', 'SAFETY', 'Public Safety & Infrastructure', 'பொது பாதுகாப்பு மற்றும் கட்டமைப்பு', 'Damaged public buildings, dangerous tree branches and unsafe shelters', 'சேதமடைந்த அரசு கட்டிடங்கள், ஆபத்தான மரக்கிளைகள் மற்றும் பேருந்து நிழற்கூடங்கள்', 'shield-alert', 7),
  ('other', 'OTHER', 'Other Government Services', 'பிற அரசு சேவைகள்', 'Public health facilities, schools and multi-department grievances', 'அரசு மருத்துவமனை, பள்ளி கட்டமைப்பு மற்றும் பிற பொது புகார்கள்', 'building-2', 8)
ON CONFLICT (id) DO NOTHING;

-- 2. Subcategories
INSERT INTO public.complaint_subcategories (id, category_id, name_en, name_ta, severity_default)
VALUES
  ('roads_potholes', 'roads', 'Road potholes', 'சாலையில் குழிகள்', 'urgent'),
  ('roads_damaged', 'roads', 'Damaged roads', 'சேதமடைந்த சாலைகள்', 'normal'),
  ('roads_construction', 'roads', 'Road construction issues', 'சாலை கட்டுமானப் பிரச்சனைகள்', 'normal'),
  ('roads_footpath', 'roads', 'Footpath damage', 'நடைபாதை சேதம்', 'normal'),
  ('roads_encroachment', 'roads', 'Road encroachment', 'சாலை ஆக்கிரமிப்பு', 'normal'),
  ('roads_blocked', 'roads', 'Blocked public roads', 'தடைசெய்யப்பட்ட பொது சாலை', 'urgent'),
  ('roads_signs', 'roads', 'Missing road signs', 'சாலை குறியீடுகள் இல்லை', 'normal'),
  ('roads_signals', 'roads', 'Damaged traffic signals', 'சேதமடைந்த போக்குவரத்து சிக்னல்', 'hazard'),
  ('roads_highway_hazard', 'roads', 'State highway road damage / unsafe shoulder', 'மாநில நெடுஞ்சாலை சேதம்', 'urgent'),

  ('water_none', 'water', 'No water supply', 'குடிநீர் விநியோகம் இல்லை', 'urgent'),
  ('water_irregular', 'water', 'Irregular water supply', 'சீரற்ற குடிநீர் விநியோகம்', 'normal'),
  ('water_leakage', 'water', 'Pipeline leakage', 'குழாய் கசிவு', 'urgent'),
  ('water_quality', 'water', 'Drinking water quality concerns', 'குடிநீர் தரம் குறித்த புகார்', 'urgent'),
  ('water_contamination', 'water', 'Water contamination reports', 'நீர் மாசுபாடு', 'hazard'),
  ('water_tap', 'water', 'Public water tap problems', 'பொது குடிநீர் குழாய் பிரச்சனை', 'normal'),
  ('water_wastage', 'water', 'Water wastage', 'நீர் வீணாதல்', 'normal'),

  ('drainage_blocked', 'drainage', 'Blocked drainage', 'வடிகால் அடைப்பு', 'urgent'),
  ('drainage_sewage', 'drainage', 'Sewage overflow', 'கழிவுநீர் வழிதல்', 'hazard'),
  ('drainage_open', 'drainage', 'Open drainage', 'திறந்த வடிகால்', 'urgent'),
  ('drainage_manholes', 'drainage', 'Damaged manholes', 'சேதமடைந்த ஆள்நுழைவு குழிகள்', 'hazard'),
  ('drainage_road_flow', 'drainage', 'Wastewater flowing onto roads', 'சாலையில் ஓடும் கழிவுநீர்', 'urgent'),
  ('drainage_stormwater', 'drainage', 'Stormwater drain blockage', 'மழைநீர் வடிகால் அடைப்பு', 'urgent'),

  ('garbage_uncollected', 'garbage', 'Uncollected garbage', 'அள்ளப்படாத குப்பை', 'normal'),
  ('garbage_illegal_dump', 'garbage', 'Illegal garbage dumping', 'சட்டவிரோத குப்பை கொட்டல்', 'normal'),
  ('garbage_bins', 'garbage', 'Overflowing public dustbins', 'நிரம்பி வழியும் குப்பைத் தொட்டிகள்', 'normal'),
  ('garbage_plastic', 'garbage', 'Plastic waste accumulation', 'பிளாஸ்டிக் குப்பை தேக்கம்', 'low'),
  ('garbage_toilets', 'garbage', 'Public toilet maintenance', 'பொது கழிவறை பராமரிப்பு', 'normal'),
  ('garbage_dead_animal', 'garbage', 'Dead animal removal', 'இறந்த விலங்கு அகற்றுதல்', 'urgent'),
  ('garbage_cleanliness', 'garbage', 'Public-space cleanliness', 'பொது இட சுகாதாரம்', 'normal'),

  ('streetlights_off', 'streetlights', 'Streetlight not working', 'தெருவிளக்கு எரியவில்லை', 'normal'),
  ('streetlights_poles', 'streetlights', 'Damaged streetlight poles', 'சேதமடைந்த தெருவிளக்கு கம்பங்கள்', 'urgent'),
  ('streetlights_dark', 'streetlights', 'Dark streets', 'இருண்ட தெருக்கள்', 'urgent'),
  ('streetlights_exposed', 'streetlights', 'Exposed streetlight junction wiring', 'திறந்த தெருவிளக்கு மின்கம்பிகள்', 'hazard'),

  ('electricity_equipment', 'electricity', 'Public electrical equipment damage', 'பொது மின்சார உபகரண சேதம்', 'hazard'),
  ('electricity_exposed_wires', 'electricity', 'Exposed public electrical wires', 'திறந்த பொது மின்கம்பிகள்', 'hazard'),
  ('electricity_poles', 'electricity', 'Damaged public electrical poles', 'சேதமடைந்த மின் கம்பங்கள்', 'hazard'),
  ('electricity_hazard', 'electricity', 'Dangerous electrical infrastructure', 'ஆபத்தான மின் கட்டமைப்பு', 'hazard'),

  ('safety_buildings', 'safety', 'Damaged public buildings', 'சேதமடைந்த அரசு கட்டிடங்கள்', 'normal'),
  ('safety_trees', 'safety', 'Dangerous tree branches', 'ஆபத்தான மரக்கிளைகள்', 'urgent'),
  ('safety_facilities', 'safety', 'Broken public facilities', 'சேதமடைந்த பொது வசதிகள்', 'normal'),
  ('safety_bus_shelter', 'safety', 'Unsafe bus shelters', 'பாதுகாப்பற்ற பேருந்து நிழற்கூடம்', 'normal'),
  ('safety_playgrounds', 'safety', 'Damaged public playgrounds', 'சேதமடைந்த விளையாட்டு மைதானம்', 'normal'),
  ('safety_other', 'safety', 'Other public infrastructure hazards', 'பிற பொது கட்டமைப்பு ஆபத்துகள்', 'urgent'),

  ('other_health', 'other', 'Public healthcare facility complaints', 'அரசு மருத்துவமனை புகார்கள்', 'normal'),
  ('other_school', 'other', 'Public school infrastructure', 'அரசு பள்ளி கட்டமைப்பு', 'normal'),
  ('other_govt_maint', 'other', 'Government facility maintenance', 'அரசு அலுவலக பராமரிப்பு', 'normal'),
  ('other_general', 'other', 'Other civic grievances', 'பிற பொதுமக்கள் புகார்கள்', 'normal')
ON CONFLICT (id) DO NOTHING;

-- 3. Verified Official Departments (Verified 2026-12-28 via official public portals)
INSERT INTO public.departments (
  id, short_code, name_en, name_ta, description_en, description_ta,
  official_website, official_complaint_portal, verified_contact, official_helpline,
  support_email, jurisdiction_scope, last_verified_date, source_url
)
VALUES
  (
    'madurai_corp', 'MCMC',
    'Madurai City Municipal Corporation', 'மதுரை மாநகராட்சி',
    'Urban local body responsible for city roads, solid waste sanitation, streetlights, local water supply & underground drainage within Madurai Corporation limits.',
    'மதுரை மாநகராட்சி எல்லைக்குள் நகர சாலைகள், குப்பை அகற்றல், தெருவிளக்குகள், குடிநீர் மற்றும் கழிவுநீர் வடிகால் சேவைகள்.',
    'https://maduraicorporation.co.in', 'https://madurai.grievancecell.org',
    'Corporation Call Centre: 7871661787', '7871661787', '',
    'Madurai City Municipal Corporation Limits', DATE '2026-12-28', 'https://maduraicorporation.co.in'
  ),
  (
    'twad_board', 'TWAD',
    'Tamil Nadu Water Supply and Drainage Board (TWAD)', 'தமிழ்நாடு குடிநீர் வடிகால் வாரியம்',
    'State authority managing regional combined water supply schemes and rural/peri-urban water supply & sewerage across Madurai District.',
    'மதுரை மாவட்டத்தின் ஊரக மற்றும் கூட்டுக் குடிநீர் திட்டங்கள் மற்றும் கழிவுநீர் வாரியம்.',
    'https://twadboard.gov.in', 'https://twadboard.gov.in',
    'Toll-free: 1916 · WhatsApp: 9499991916', '1916', '',
    'Madurai District Peri-Urban & Rural Water Schemes', DATE '2026-12-28', 'https://twadboard.gov.in'
  ),
  (
    'tnpdcl_tangedco', 'TNPDCL',
    'TNPDCL / TANGEDCO (Tamil Nadu Electricity Distribution)', 'தமிழ்நாடு மின் உற்பத்தி மற்றும் பகிர்மான கழகம்',
    'Electricity utility responsible for transformers, distribution lines, EB poles, exposed utility cables and power infrastructure safety.',
    'மின்மாற்றிகள், மின் விநியோக கம்பிகள், மின் கம்பங்கள் மற்றும் மின் விநியோகப் பாதுகாப்பு.',
    'https://www.tnpdcl.org', 'https://www.tnebltd.gov.in/cgrfonline/',
    'Minnagam 24x7 Consumer Call Centre: 94987 94987', '9498794987', '',
    'Tamil Nadu Electricity Distribution Network (Madurai Region)', DATE '2026-12-28', 'https://www.tnpdcl.org'
  ),
  (
    'tn_highways', 'TNHW',
    'Tamil Nadu Highways Department (Madurai Division)', 'தமிழ்நாடு நெடுஞ்சாலைத் துறை',
    'State highways authority responsible for state highways, major district roads, bridges and highway encroachments in Madurai District.',
    'மதுரை மாவட்ட மாநில நெடுஞ்சாலைகள், முக்கிய மாவட்ட சாலைகள் மற்றும் பாலங்கள்.',
    'https://tnhighways.tn.gov.in', 'https://madurai.nic.in',
    'Madurai District Official Administration Portal', '', '',
    'State Highways & Major District Roads in Madurai', DATE '2026-12-28', 'https://tnhighways.tn.gov.in'
  ),
  (
    'tn_police', 'TNPOLICE',
    'Tamil Nadu Police (Madurai City & Rural)', 'தமிழ்நாடு காவல்துறை',
    'Law enforcement, road traffic obstructions, damaged traffic signals and public safety emergencies.',
    'சட்டம் ஒழுங்கு, போக்குவரத்து சிக்னல்/தடைகள் மற்றும் அவசர பொது பாதுகாப்பு.',
    'https://eservices.tnpolice.gov.in', 'https://eservices.tnpolice.gov.in',
    'ERSS: 112 · Control: 100 · Traffic: 103 · Cyber: 1930 · Women: 1091/181', '112', '',
    'Madurai City & District Police Jurisdiction', DATE '2026-12-28', 'https://eservices.tnpolice.gov.in'
  ),
  (
    'tn_cm_helpline', 'CM1100',
    'Tamil Nadu CM Helpline (Mudhalvarin Mugavari)', 'தமிழ்நாடு முதலமைச்சர் உதவி மையம் (முதல்வரின் முகவரி)',
    'Statewide single-window grievance redressal portal for general government services, multi-departmental complaints, healthcare & school infrastructure.',
    'அனைத்து அரசுத் துறை சேவைகள், அரசு மருத்துவமனை, பள்ளி கட்டமைப்பு மற்றும் பொது புகார்களுக்கான ஒருங்கிணைந்த தளம்.',
    'https://cmhelpline.tnega.org', 'https://cmhelpline.tnega.org',
    'Helpline: 1100 (7 AM – 10 PM)', '1100', 'cmhelpline@tn.gov.in',
    'All Tamil Nadu State Government Departments (Madurai District)', DATE '2026-12-28', 'https://cmhelpline.tnega.org'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Department-to-Category & Subcategory Routing Rules
INSERT INTO public.department_category_mappings (category_id, subcategory_id, department_id, priority_rank, routing_notes_en, routing_notes_ta)
VALUES
  ('roads', NULL, 'madurai_corp', 1, 'Municipal city roads, footpaths & local encroachments inside Madurai Corporation.', 'மாநகராட்சி எல்லைக்குள் உள்ள நகர சாலைகள் மற்றும் நடைபாதைகள்.'),
  ('roads', 'roads_highway_hazard', 'tn_highways', 1, 'State highways & major district roads are maintained by TN Highways Department.', 'மாநில நெடுஞ்சாலைப் புகார்கள் நெடுஞ்சாலைத் துறையிடம் சமர்ப்பிக்கப்பட வேண்டும்.'),
  ('roads', 'roads_signals', 'tn_police', 1, 'Traffic signal failures & road obstructions should also be reported to Traffic Police (103).', 'போக்குவரத்து சிக்னல் மற்றும் சாலைத் தடைகளுக்கு போக்குவரத்து காவல்துறை (103).'),
  ('roads', 'roads_blocked', 'tn_police', 2, 'Emergency road blockages may require Madurai Traffic Police coordination.', 'அவசர சாலைத் தடைகளுக்கு காவல்துறை உதவி.'),

  ('water', NULL, 'madurai_corp', 1, 'Within Madurai Corporation limits, municipal water distribution is handled by Madurai Corporation.', 'மாநகராட்சி பகுதி குடிநீர் புகார்கள் மதுரை மாநகராட்சி மூலம் கையாளப்படும்.'),
  ('water', NULL, 'twad_board', 2, 'For TWAD combined water schemes & peri-urban/rural Madurai areas, contact TWAD Helpline 1916.', 'ஊரக மற்றும் கூட்டுக் குடிநீர் திட்டங்களுக்கு தமிழ்நாடு குடிநீர் வடிகால் வாரியம் (1916).'),

  ('drainage', NULL, 'madurai_corp', 1, 'Underground drainage, blocked stormwater drains & manholes in Madurai city.', 'மதுரை மாநகராட்சி வடிகால் மற்றும் கழிவுநீர் பராமரிப்பு.'),
  ('drainage', NULL, 'twad_board', 2, 'Peri-urban/rural combined drainage schemes under TWAD jurisdiction.', 'ஊரக வடிகால் திட்டப் பகுதிகளுக்கு குடிநீர் வடிகால் வாரியம்.'),

  ('garbage', NULL, 'madurai_corp', 1, 'Solid waste collection, dustbins & sanitation inside Madurai Corporation.', 'மதுரை மாநகராட்சி குப்பை சேகரிப்பு மற்றும் சுகாதாரப் பிரிவு.'),

  ('streetlights', NULL, 'madurai_corp', 1, 'Municipal streetlight maintenance inside Madurai Corporation limits.', 'மதுரை மாநகராட்சி தெருவிளக்கு பராமரிப்பு.'),
  ('streetlights', 'streetlights_exposed', 'tnpdcl_tangedco', 1, 'Exposed utility mains or EB line faults require immediate TNPDCL / Minnagam (9498794987) response.', 'திறந்த மின்கம்பி ஆபத்திற்கு உடனடியாக தமிழ்நாடு மின் வாரியத்தை (94987 94987) தொடர்பு கொள்ளவும்.'),

  ('electricity', NULL, 'tnpdcl_tangedco', 1, 'All public transformers, EB poles and exposed electric wires are routed to TNPDCL / TANGEDCO.', 'அனைத்து மின்சார கட்டமைப்பு புகார்களும் தமிழ்நாடு மின் வாரியத்திடம் (TNPDCL) அனுப்பப்படும்.'),

  ('safety', NULL, 'madurai_corp', 1, 'Urban trees, parks, bus shelters & municipal civic hazards.', 'ஆபத்தான மரக்கிளைகள், பேருந்து நிழற்கூடங்கள் மற்றும் பொது வசதிகள்.'),
  ('safety', NULL, 'tn_police', 2, 'Immediate public safety emergencies require ERSS 112 / 100.', 'அவசர பாதுகாப்பு சூழ்நிலைகளுக்கு 112 / 100.'),
  ('safety', NULL, 'tn_cm_helpline', 3, 'Escalate unresolved state infrastructure hazards via CM Helpline 1100.', 'தீர்வாகாத கட்டமைப்பு புகார்களுக்கு முதல்வர் உதவி மையம் 1100.'),

  ('other', NULL, 'tn_cm_helpline', 1, 'Public healthcare, schools and cross-department grievances are routed to CM Helpline (Mudhalvarin Mugavari).', 'அரசு மருத்துவமனை, பள்ளிகள் மற்றும் பிற துறை புகார்களுக்கு முதல்வரின் முகவரி (1100).')
ON CONFLICT DO NOTHING;

-- 5. Verified Madurai Civic Localities Directory (ward numbers intentionally NULL until verified against official ward maps)
INSERT INTO public.department_jurisdictions (
  department_id, city, zone_name, ward_number, locality_name, locality_name_ta,
  boundary_point, is_verified, verification_note, source_url
)
VALUES
  ('madurai_corp', 'Madurai', 'Central Madurai', NULL, 'KK Nagar', 'கே.கே. நகர்', ST_SetSRID(ST_MakePoint(78.1460, 9.9336), 4326)::geography, TRUE, 'Recognized Madurai urban locality; exact municipal ward number kept NULL until official ward boundary import.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'Central Madurai', NULL, 'Anna Nagar', 'அண்ணா நகர்', ST_SetSRID(ST_MakePoint(78.1476, 9.9209), 4326)::geography, TRUE, 'Recognized Madurai urban locality; exact municipal ward number pending official gazette map import.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'West Madurai', NULL, 'Kalavasal', 'காளவாசல்', ST_SetSRID(ST_MakePoint(78.0956, 9.9255), 4326)::geography, TRUE, 'Recognized Madurai urban locality; exact ward number left unpopulated intentionally.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'Central Madurai', NULL, 'Simmakkal', 'சிம்மக்கல்', ST_SetSRID(ST_MakePoint(78.1202, 9.9258), 4326)::geography, TRUE, 'Recognized Madurai heritage commercial locality.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'North Madurai', NULL, 'Tallakulam', 'தல்லாகுளம்', ST_SetSRID(ST_MakePoint(78.1335, 9.9383), 4326)::geography, TRUE, 'Recognized Madurai locality.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'South Madurai', NULL, 'Thirupparankundram', 'திருப்பரங்குன்றம்', ST_SetSRID(ST_MakePoint(78.0715, 9.8825), 4326)::geography, TRUE, 'Recognized Madurai locality.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'West Madurai', NULL, 'SS Colony', 'எஸ்.எஸ். காலனி', ST_SetSRID(ST_MakePoint(78.1016, 9.9189), 4326)::geography, TRUE, 'Recognized Madurai locality.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'East Madurai', NULL, 'Teppakulam', 'தெப்பக்குளம்', ST_SetSRID(ST_MakePoint(78.1484, 9.9102), 4326)::geography, TRUE, 'Recognized Madurai locality.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'North Madurai', NULL, 'Koodal Nagar', 'கூடல் நகர்', ST_SetSRID(ST_MakePoint(78.1088, 9.9571), 4326)::geography, TRUE, 'Recognized Madurai locality.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'South Madurai', NULL, 'Villapuram', 'வில்லாபுரம்', ST_SetSRID(ST_MakePoint(78.1243, 9.9001), 4326)::geography, TRUE, 'Recognized Madurai locality.', 'https://maduraicorporation.co.in'),
  ('madurai_corp', 'Madurai', 'North Madurai', NULL, 'Mattuthavani', 'மாட்டுத்தாவணி', ST_SetSRID(ST_MakePoint(78.1573, 9.9482), 4326)::geography, TRUE, 'Recognized Madurai transport hub locality.', 'https://maduraicorporation.co.in'),
  ('twad_board', 'Madurai District', 'Peri-Urban / Rural', NULL, 'Alanganallur', 'அலங்காநல்லூர்', ST_SetSRID(ST_MakePoint(78.0886, 10.0630), 4326)::geography, TRUE, 'Madurai District peri-urban/rural block covered by TWAD water schemes.', 'https://twadboard.gov.in')
ON CONFLICT DO NOTHING;
