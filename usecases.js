'use strict';
/* Use-case library for client walkthroughs.
   Tags: hot = most asked for right now, need = urgent problem clients are losing money or safety on today,
   roi = quick, easy-to-show payback. Outcomes are qualitative on purpose: no invented percentages. */
window.USECASES=[
 {k:'factory',l:'Factory automation',m:['proinspect','prospc','proyield'],pitch:'Cameras and sensors on the line that check every unit, every operator step and every machine, all shift long.',items:[
  {t:'Assembly check: missing or wrong part',tags:['hot','roi'],m:'proinspect',d:'Camera checks every unit against its bill of materials at the station: bolt, washer, clip, connector, label.',g:'A held unit before it leaves the station, with the exact part and position missing. No escapes to the customer.'},
  {t:'Visual surface defect inspection',tags:['hot'],m:'proinspect',d:'Finds scratches, dents, porosity, burrs and colour mismatch on parts and painted panels.',g:'Same standard on every part, every shift, with a photo record of each reject.'},
  {t:'PPE compliance on the shop floor',tags:['need'],m:'prosafe',d:'Helmet, gloves, safety shoes, vest and goggles checked by zone, with the zone rule set by the safety team.',g:'A live list of violations by zone and shift, and an audit-ready history.'},
  {t:'Robot cell and press guarding',tags:['need'],m:'proinspect',d:'Alerts or stops when a person enters a robot cell, press zone or conveyor danger area.',g:'Fewer near misses and a recorded reason for every stop.'},
  {t:'Operator cycle time and idle time',tags:['roi'],m:'proinspect',d:'Measures each station cycle from camera, compares with standard time and flags idle stretches.',g:'Where the line is slow, by station and hour, without a person with a stopwatch.'},
  {t:'Packing count and label check',tags:['hot','roi'],m:'proinspect',d:'Counts items in the box, reads the label and matches it with the order before the box is sealed.',g:'No short or wrong shipments, and proof of what went into every box.'},
  {t:'Live SPC from gauges',tags:['roi'],m:'prospc',d:'Readings flow from gauges into X-bar, R and capability charts as parts are measured.',g:'Process drift caught on the shop floor before it turns into rejects.'},
  {t:'Yield and scrap in money',tags:['roi'],m:'proyield',d:'Good parts, rejects and raw material used, converted into rupees every shift.',g:'The plant head and finance see the cost of scrap the same day, not at month end.'}
 ]},
 {k:'trace',l:'Traceability and quality',m:['protrace'],pitch:'Every part tied to its station, operator, machine, batch and test result, from raw material to dispatch.',items:[
  {t:'Part genealogy, serial to batch',tags:['hot','need'],m:'protrace',d:'Links every finished serial number to its child parts, supplier lots and process records.',g:'Answer a customer complaint in minutes: which units, which batch, which shift.'},
  {t:'Route enforcement (poka-yoke)',tags:['need'],m:'protrace',d:'A unit cannot move to the next station until the previous step passed.',g:'No skipped operations and no units that bypass a test.'},
  {t:'Serial and label reading',tags:['hot'],m:'protrace',d:'Reads printed and laser-marked serials, QR and barcodes from camera at each station.',g:'No manual entry and no typing mistakes in the record.'},
  {t:'Rework loop tracking',tags:['roi'],m:'protrace',d:'Tracks every held unit through rework and re-check until it is closed.',g:'No unit forgotten in rework, and the real cost of rework by cause.'},
  {t:'Containment in minutes',tags:['need'],m:'protrace',d:'Forward and backward trace from one bad lot to every affected unit, in stock or shipped.',g:'A recall limited to the units that really need it.'},
  {t:'ERP and MES handshake',tags:['roi'],m:'protrace',d:'Finished lots, goods receipts and inspection results posted to SAP or the MES automatically.',g:'One version of the truth between the shop floor and the office.'},
  {t:'Audit-ready history',tags:['hot'],m:'protrace',d:'Who did what, when and on which machine, stored for every unit.',g:'Customer and certification audits answered from the screen.'}
 ]},
 {k:'warehouse',l:'Warehouse and logistics',m:['prowms','prodock'],pitch:'Cameras that count, check and time every pick, pallet, forklift and truck.',items:[
  {t:'Dock and truck turnaround time',tags:['hot','roi'],m:'prodock',d:'Times every truck from arrival to departure and every bay from open to idle.',g:'More trucks through the same docks and proof of detention charges.'},
  {t:'Forklift and pedestrian proximity',tags:['need'],m:'prowms',d:'Alerts when a person walks into a forklift path or a no-walk zone.',g:'Fewer collisions and a near-miss record the safety team can act on.'},
  {t:'Pick verification',tags:['hot'],m:'prowms',d:'Checks that the picked item and quantity match the pick task.',g:'Fewer wrong shipments and returns.'},
  {t:'Pallet and carton counting',tags:['roi'],m:'prodock',d:'Counts pallets and cartons loaded or unloaded at each dock.',g:'Disputes with transporters settled with video proof.'},
  {t:'Damage check at receiving',tags:['need'],m:'prodock',d:'Spots crushed, wet or torn cartons as goods are unloaded.',g:'Damage claimed from the supplier before it is signed for.'},
  {t:'Bay and rack occupancy',tags:['roi'],m:'prowms',d:'Shows which bays and staging lanes are full, empty or blocked.',g:'Space used better before buying more space.'},
  {t:'Gate entry by number plate',tags:['hot'],m:'prodock',d:'Reads vehicle number plates at the gate and matches them with expected arrivals.',g:'Faster gate-in and a clean record of every vehicle.'}
 ]},
 {k:'retail',l:'Retail and apparel showrooms',m:['proshield','proflow'],pitch:'Loss prevention and customer service measured on camera, for apparel, jewellery, electronics and supermarkets.',items:[
  {t:'Theft and concealment detection in apparel showrooms',tags:['need','hot'],m:'proshield',d:'Flags garments taken off the rail and hidden in bags or under clothing, and tags removed on the floor.',g:'Staff alerted while the shopper is still in the store, with the clip as evidence.'},
  {t:'Trial room garment count',tags:['need','roi'],m:'proshield',d:'Counts garments carried into and out of each trial room.',g:'Missing pieces noticed at the trial room door, not at stock-take.'},
  {t:'Items not scanned at billing',tags:['hot'],m:'proshield',d:'Matches what crosses the counter with what was billed, at staffed and self-checkout tills.',g:'Sweethearting and missed scans flagged per till and per cashier.'},
  {t:'Jewellery tray and counter watch',tags:['need'],m:'proshield',d:'Counts pieces on a tray before and after each customer, and flags tray swaps.',g:'Losses spotted at the counter, while the customer is still there.'},
  {t:'Queue length and counter staffing',tags:['hot','roi'],m:'proflow',d:'Measures queue length, wait and service time at each counter, every hour.',g:'Open another counter before customers walk out.'},
  {t:'Customer attention time',tags:['roi'],m:'proflow',d:'Measures how long a customer waits before staff attend to them.',g:'Better conversion on high-value floors.'},
  {t:'Footfall, dwell and hot zones',tags:['roi'],m:'proflow',d:'Counts visitors and shows where they stop and how long they stay.',g:'Display and staff placed where shoppers actually go.'},
  {t:'After-hours intrusion',tags:['need'],m:'proshield',d:'Detects people in the store after closing and sends an alert with the clip.',g:'Response in minutes instead of discovery the next morning.'}
 ]},
 {k:'fitness',l:'Gyms and fitness centres',m:['promember'],pitch:'Every member, fee and machine accounted for, from the entry gate to the floor.',items:[
  {t:'Card sharing and tailgating at entry',tags:['hot','roi'],m:'promember',d:'Flags more than one person entering on a single card swipe.',g:'Revenue recovered from people using someone else\'s membership.'},
  {t:'Members inside with fees due',tags:['roi'],m:'promember',d:'Matches check-ins with fee status at the time of entry.',g:'Renewals collected at the front desk the same day.'},
  {t:'Peak occupancy and staffing',tags:['hot'],m:'promember',d:'Live count on the floor and in each studio, by hour.',g:'Trainers rostered to the real peak hours.'},
  {t:'Equipment usage',tags:['roi'],m:'promember',d:'Shows which machines are used, idle or queued for.',g:'Spend on new equipment where members actually wait.'},
  {t:'Member safety on the floor',tags:['need'],m:'promember',d:'Detects a fall or a person lying still on the floor or in a studio.',g:'Staff reach the member within seconds.'}
 ]},
 {k:'safety',l:'Fire and safety',m:['prosafe'],pitch:'Seeing smoke, flame and unsafe acts on camera, earlier than a sensor or a round.',items:[
  {t:'Smoke and flame early warning',tags:['need','hot'],m:'prosafe',d:'Detects smoke and flame on existing cameras, in stores, warehouses and open yards.',g:'Alarm in seconds, often before a ceiling detector reacts.'},
  {t:'Person down and fall detection',tags:['need'],m:'prosafe',d:'Detects a person who has fallen or is lying still.',g:'Help reaches lone workers in time.'},
  {t:'Restricted zone intrusion',tags:['hot'],m:'prosafe',d:'Alerts when anyone enters an electrical room, tank farm or hazardous area without a permit.',g:'Permit-to-work rules enforced on camera.'},
  {t:'Blocked fire exits and aisles',tags:['need'],m:'prosafe',d:'Flags pallets or goods left in front of exits and in marked walkways.',g:'Exits stay clear between audits.'},
  {t:'Evacuation headcount',tags:['hot'],m:'prosafe',d:'Counts people out at the assembly point against the people inside.',g:'Responders know at once if anyone is still inside.'},
  {t:'Chimney and stack emission watch',tags:['roi'],m:'prosafe',d:'Watches stack plumes for colour and density outside normal limits.',g:'Early warning before a pollution-board notice.'}
 ]},
 {k:'health',l:'Hospitals and clinics',m:['proflow','prosafe'],pitch:'Waiting times, patient safety and restricted areas measured on the cameras a hospital already has.',items:[
  {t:'OPD queue and waiting time',tags:['hot','roi'],m:'proflow',d:'Measures waiting time from registration to consultation at each OPD counter.',g:'Doctors and counters scheduled to cut waiting time.'},
  {t:'Patient fall detection in wards',tags:['need'],m:'prosafe',d:'Detects a patient fall or a patient leaving the bed at night.',g:'Nurses alerted at once, fewer injury cases.'},
  {t:'Restricted area access',tags:['need'],m:'prosafe',d:'Alerts on entry to ICU, pharmacy stores and server rooms outside the access list.',g:'Sensitive areas protected without extra guards.'}
 ]}
];
window.UC_TAGS={hot:'Hot seller',need:'Need of the hour',roi:'Quick payback'};
