<script setup>
const { $directus, $readItems, $createItem } = useNuxtApp()
// const props = defineProps({
//     projects: {
//         type: Array,
//         default: null,
//     },
// })

const projects = ref([
  {
    "counties": [
      1
    ],
    "sponsor": "Broome County",
    "category": "Shared Services / Planning",
    "name": "Broome County Strategic Planning",
    "description": "Develop a 3-part strategic plan that analyzes Broome County's current and future operational, housing, and energy efficiency needs.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9108412,
        42.0965225
      ]
    },
    "link": ""
  },
  {
    "counties": [
      2
    ],
    "sponsor": "Chenango County",
    "category": "Shared Services / Planning",
    "name": "Chenango County 2050 Vision Plan",
    "description": "Create an aggressive vision of projects and initiatives to spur Chenango County growth into the future.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "90,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.5262212,
        42.5319504
      ]
    },
    "link": ""
  },
  {
    "counties": [
      7
    ],
    "sponsor": "Cortland County",
    "category": "Shared Services / Planning",
    "name": "Cortland County Strategic Development Plan",
    "description": "Develop a strategic development plan for Cortland County. This strategic development plan will foster increased community resilience and generate positive economic impacts throughout Cortland County communities.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "100,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.1764097,
        42.601049
      ]
    },
    "link": ""
  },
  {
    "counties": [
      5
    ],
    "sponsor": "Delaware County",
    "category": "Shared Services / Planning",
    "name": "Delaware County Strategic Action Plan",
    "description": "Develop a plan, including public outreach, analysis of data, development of goals and objectives and the creation of a strategic action plan to meet the goals established.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.9124319,
        42.2787048
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Village of Johnson City",
    "category": "Shared Services / Planning",
    "name": "Downtown Parking Plan and Feasibility Study",
    "description": "Complete a downtown parking plan with parking structure feasibility study.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "50,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.954964,
        42.115688
      ]
    },
    "link": ""
  },
  {
    "counties": [
      5,
      6,
      8
    ],
    "sponsor": "ONC BOCES",
    "category": "Workforce / Education Development",
    "name": "Driving the Regional Economy",
    "description": "Purchase a Commercial Driver's License (CDL) Class A vehicle, which would allow the organization to offer CDL Class A training.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "86,925",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.921112,
        42.589169
      ]
    },
    "link": ""
  },
  {
    "counties": [
      7,
      4,
      3
    ],
    "sponsor": "Tompkins Cortland Community College (TC3)",
    "category": "Workforce / Education Development",
    "name": "Increasing Tourism Career Pathways",
    "description": "Develop an \"earn and learn\" pilot program that develops micro credentials to be earned as part of career pathways towards high-wage in-demand tourism jobs.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.29821,
        42.50252
      ]
    },
    "link": ""
  },
  {
    "counties": [
      2
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Community Development",
    "name": "Innovative Readiness Training: Chenango Engineering",
    "description": "Provide engineering services to the Chenango County Fairgrounds and Fire Training Center.",
    "year_awarded": 2023,
    "investor": "IRT",
    "total_amount_awarded": "",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.523781,
        42.531219
      ]
    },
    "link": "https://www.evesun.com/news/stories/2023-06-09/38454/New-fire-training-building-to-be-completed-next-week-in-Norwich"
  },
  {
    "counties": [
      5
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Community Development",
    "name": "Innovative Readiness Training: Healthy Delaware 2023",
    "description": "Provide medical, dental, optical, and veterinary services to Delaware County residents.",
    "year_awarded": 2023,
    "investor": "IRT",
    "total_amount_awarded": "585,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.130508,
        42.16832
      ]
    },
    "link": "https://www.thedailystar.com/news/delaware-county-to-host-military-readiness-training-program/article_af72de64-b2ee-11ed-a1c2-479037dea8a9.html"
  },
  {
    "counties": [
      6
    ],
    "sponsor": "Otsego County",
    "category": "Shared Services / Planning",
    "name": "Otsego County Strategic Prioritization Plan Update",
    "description": "Develop a Strategic County Plan with robust resident engagement in order to set new and updated priorities in the wake of the COVID-19 Pandemic.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "60,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.9297327,
        42.7006657
      ]
    },
    "link": ""
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Waverly Central School District",
    "category": "Workforce / Education Development",
    "name": "Project LAUNCH at Waverly School District",
    "description": "Develop a 6-12 month transitional employment program to provide instruction, 400 hours of authentic paid work-experiences, and job coaching.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "124,605",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.53287,
        42.01319
      ]
    },
    "link": ""
  },
  {
    "counties": [
      3
    ],
    "sponsor": "Finger Lakes ReUse, Inc.",
    "category": "Workforce / Education Development",
    "name": "ReUse Technical Assistance & Capacity Building Program",
    "description": "Develop a Technical Assistance Program for communities interested in establishing their own reuse operations, based on the nationally-recognized Community ReUse Center model",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "248,275",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.5051558,
        42.4302379
      ]
    },
    "link": ""
  },
  {
    "counties": [
      6
    ],
    "sponsor": "Otsego County IDA",
    "category": "Asset / Infrastructure Development",
    "name": "Richfield Springs Eco-Business Park",
    "description": "Construct a new business park which would allow businesses to expand in the northern end of Otsego County.",
    "year_awarded": 2023,
    "investor": "ARC / EDA",
    "total_amount_awarded": "1,700,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.985107,
        42.853432
      ]
    },
    "link": "https://www.learncra.com/eda-1-2-million-invested-to-establish-new-business-park-in-richfield-ny/"
  },
  {
    "counties": [
      8
    ],
    "sponsor": "Schoharie County",
    "category": "Shared Services / Planning",
    "name": "Schoharie County Comprehensive Housing Study",
    "description": "Draft a comprehensive housing study to identify trends, goals, and strategies to improve the overall housing stock in the County.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "85,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.3121643,
        42.6634867
      ]
    },
    "link": ""
  },
  {
    "counties": [
      5
    ],
    "sponsor": "Delaware County IDA",
    "category": "Economic Development",
    "name": "Sheffield Industrial and Commercial Park",
    "description": "Design a Master Site Plan the industrial park and engineering plan.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "25,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.13625,
        42.17324
      ]
    },
    "link": ""
  },
  {
    "counties": [
      3
    ],
    "sponsor": "Tompkins County Area Development",
    "category": "Economic Development",
    "name": "Southworks District Infrastructure Upgrade Plan",
    "description": "Study essential infrastructure upgrades as a critical need for the transformation of an abandoned industrial site into a vibrant mixed-use neighborhood including residential, commercial, and manufacturing uses.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "250,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.4964344,
        42.4328696
      ]
    },
    "link": "https://ithacavoice.org/2022/12/emerson-power-site-gets-new-ownership-new-branding/"
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Tioga County IDA",
    "category": "Economic Development",
    "name": "Tioga County Industrial Pocket: PEMB Buildings",
    "description": "Prepare engineering design plans for two 40,000 SF buildings to determine feasibility of construction, for manufacturing and warehousing.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "26,050",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.327041,
        42.056844
      ]
    },
    "link": ""
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Tioga County",
    "category": "Shared Services / Planning",
    "name": "Tioga County Strategic Operations Plan",
    "description": "Create an updated county governmental operations strategic plan that will guide operations for the next five to ten years.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "25,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.266485,
        42.1008653
      ]
    },
    "link": ""
  },
  {
    "counties": [
      3
    ],
    "sponsor": "Tompkins County",
    "category": "Shared Services / Planning",
    "name": "Tompkins County Strategic Operations Plan",
    "description": "Create a county operations strategic plan to prioritize investments in government operations to more efficiently and effectively serve community needs while improving organizational resiliency.",
    "year_awarded": 2023,
    "investor": "ARC",
    "total_amount_awarded": "160,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.4977345,
        42.4424513
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1
    ],
    "sponsor": "The Agency - Broome County IDA/LDC",
    "category": "Economic Development",
    "name": "Broome County Developable Site Inventory Project",
    "description": "Finish the expansive phase 2 of our County wide developable site inventory and spec sheets. With all the developable sites identified in phase 1, phase 2 will grade each property and create spec sheets with significant details included on the top rated sites.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "87,939",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.906109,
        42.133106
      ]
    },
    "link": ""
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Tioga County Industrial Development Agency",
    "category": "Workforce / Education Development",
    "name": "Building a Talent Pipeline",
    "description": "Develop and support educational programs and institutions to prepare students in grades 9-12 for post-secondary education by establishing work-based learning opportunities for students, while fostering workforce ready skills and supporting talent development for employers across the region.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "75,000",
    "business_served": 17,
    "jobs_created": "",
    "workforce_served": 28,
    "location": {
      "type": "Point",
      "coordinates": [
        -76.26664,
        42.10098
      ]
    },
    "link": "https://www.ithaca.com/news/candor/tioga-ida-interested-in-new-role/article_8c4d5dd2-9d39-11eb-a242-53faf1496cda.html"
  },
  {
    "counties": [
      5,
      6,
      8
    ],
    "sponsor": "DCMO BOCES",
    "category": "Workforce / Education Development",
    "name": "Closing the Gap - Mentoring",
    "description": "Develop a model to improve workforce development using mentors as vehicles to connect students with employers.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "78,290",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.521798,
        42.584968
      ]
    },
    "link": "https://www.dcmoboces.com/protected/ArticleView.aspx?iid=50G32Y&dasi=3I2Y"
  },
  {
    "counties": [
      8
    ],
    "sponsor": "Cobleskill Agricultural Society",
    "category": "Economic Development",
    "name": "Cobleskill Agricultural Society Community Kitchen",
    "description": "Construct a community kitchen facility at the Cobleskill Fairgrounds to be available of community use, in particular to small rural agribusinesses or entrepreneurs seeking to sell products at market which requires preparation in a DOH approved kitchen facility.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "127,500",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.4807832,
        42.6754851
      ]
    },
    "link": ""
  },
  {
    "counties": [
      7,
      4,
      3
    ],
    "sponsor": "Tompkins Cortland Community College (TC3)",
    "category": "Workforce / Education Development",
    "name": "Healthcare & Wellness Program Development",
    "description": "Develop 4 micro-credentialling programs & a related degree program.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.29821,
        42.50252
      ]
    },
    "link": ""
  },
  {
    "counties": [
      2
    ],
    "sponsor": "Chenango County",
    "category": "Economic Development",
    "name": "Lt Warren E. Eaton Airport Bldgs. Renovations",
    "description": "Renovate building & hanger",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "200,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.526444,
        42.567068
      ]
    },
    "link": "https://www.thedailystar.com/news/lifestyles/local-airports-work-to-connect-to-communities/article_6cd63e92-688c-5af5-bc8e-23b8b75e99dc.html"
  },
  {
    "counties": [
      2,
      5,
      6,
      8
    ],
    "sponsor": "Leatherstocking Education and Alcoholism Addictions Foundation (LEAF)",
    "category": "Workforce / Education Development",
    "name": "North4 INSPIRE",
    "description": "Assist and support people in recovery through education, training, and wraparound services in order to attain or improve employment while improving the economic stability and workplace culture of small businesses through the use of an adaptive, evidence-based prevention model.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "378,704",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.0621865416119,
        42.4542010027431
      ]
    },
    "link": "https://southerntier8.org/regional-news/leaf-awarded-378-704-for-recovery-workforce-program"
  },
  {
    "counties": [
      5,
      6
    ],
    "sponsor": "Otsego County IDA",
    "category": "Economic Development",
    "name": "Otsego County Innovation/Acceleration Center",
    "description": "Help start up businesses to test their products, manufacturer them, & market them.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.0621865416119,
        42.4542010027431
      ]
    },
    "link": "https://www.cnybj.com/otsego-innovation-and-acceleration-center-opens-in-oneonta/"
  },
  {
    "counties": [
      2,
      5,
      6
    ],
    "sponsor": "Friends of Recovery of Delaware and Otsego Counties, Inc.",
    "category": "Workforce / Education Development",
    "name": "Rural Recovery Development Opportunities and Career Services (RR-DOCS)",
    "description": "Provide workers in recovery with wrap-around support services to better prepare for successful entry into workforce.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "500,000",
    "business_served": 2,
    "jobs_created": "",
    "workforce_served": 19,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.0605660071965,
        42.4597494885264
      ]
    },
    "link": "https://www.gillibrand.senate.gov/news/press/release/schumer-gillibrand-announce-500000-in-federal-funding-for-substance-use-disorder-recovery-services-in-delaware-and-otsego-counties-/"
  },
  {
    "counties": [
      3
    ],
    "sponsor": "Town of Dryden",
    "category": "Asset / Infrastructure Development",
    "name": "Town of Dryden Southern Tier Network Expansion",
    "description": "Construct a fiber network from the Town of Dryden Municipal Building to SUNY Tompkins Cortland Community College and connect to Open Access Southern Tier Network in Ithaca.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "612,614",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.2864605,
        42.4909267
      ]
    },
    "link": "https://whcuradio.com/news/025520-town-of-dryden-receiving-over-620000-to-expand-broadband-access/"
  },
  {
    "counties": [
      1,
      4
    ],
    "sponsor": "Southern Tier Zoological Society, Inc.",
    "category": "Workforce / Education Development",
    "name": "Wild About Wellness",
    "description": "Support the development of skilled workforce and creation of small businesses in health related fields.",
    "year_awarded": 2022,
    "investor": "ARC",
    "total_amount_awarded": "149,032",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9122498,
        42.0749614
      ]
    },
    "link": "https://www.binghamtonhomepage.com/news/wild-about-wellness-takes-fitness-outdoors/"
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Broome County",
    "category": "Asset / Infrastructure Development",
    "name": "Broome County Innovation District Fiber Enhancement and Smart Cities Plan",
    "description": "Development of the Broome County Innovation District Fiber Enhancement and Smart Cities Plan",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "50,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9108412,
        42.0965225
      ]
    },
    "link": "https://www.wicz.com/story/45726562/broome-county-is-taking-steps-into-bright-future-with-fiber-technology"
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Workforce / Education Development",
    "name": "Collaborative Recovery Empowerment of the Southern Tier (CREST)",
    "description": "Develop the first New York State regional ecosystem to assist underemployed individuals in recovery, and local employers improve workplace wellness with Broome Tioga Workforce, Family Counciling Services of Cortland, LEAF, The Council of Tompkins County, and The Agency.",
    "year_awarded": 2021,
    "investor": "ARC / EDA",
    "total_amount_awarded": "609,237",
    "business_served": 61,
    "jobs_created": "",
    "workforce_served": 168,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.91316,
        42.09969
      ]
    },
    "link": "https://southerntier8.org/regional-news/southern-tier-8-regional-board-secured-959-000-to-support-the-substance-use-disorder-recovery-workforce"
  },
  {
    "counties": [
      1,
      2,
      4,
      5,
      7,
      8
    ],
    "sponsor": "Rural Health Network for South Central NY",
    "category": "Community Development",
    "name": "GetThere Transportation to Employment Program",
    "description": "Remove transportation as a barrier to employment by providing safe, reliable, and sustainable transportation to employment strategies that help program participants achieve long-term, stable employment.",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": 166,
    "jobs_created": 1,
    "workforce_served": 294,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.87813,
        42.10489
      ]
    },
    "link": "https://www.evesun.com/news/stories/2021-09-01/35188/Rural-Health-Network-receives-150,000-for-GetThere-program"
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Ithaca College",
    "category": "Workforce / Education Development",
    "name": "Physician Assistant Program at Ithaca College",
    "description": "Prepare students for jobs as Physician Assistants in underserved communities.",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "147,233",
    "business_served": "",
    "jobs_created": 3,
    "workforce_served": 70,
    "location": {
      "type": "Point",
      "coordinates": [
        -76.481689,
        42.42105
      ]
    },
    "link": "https://theithacan.org/news/ic-physicians-assistant-program-approved-for-accreditation/"
  },
  {
    "counties": [
      5,
      6,
      8
    ],
    "sponsor": "Schoharie Economic Enterprise Corporation (SEEC)",
    "category": "Economic Development",
    "name": "Regional Independent Food Processing",
    "description": "Create a business plan to build a profitable, sustainable, state-of-the art independent processing facility that serves as a pilot program for the Region.",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "25,000",
    "business_served": 87,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.309883,
        42.665871
      ]
    },
    "link": "https://www.cobleskilltimesjournal.com/article.asp?id=105534"
  },
  {
    "counties": [
      1,
      2,
      6
    ],
    "sponsor": "Health Workforce New York, Inc.",
    "category": "Workforce / Education Development",
    "name": "The Hub Online Health Career Center",
    "description": "Enhance recruitment, training, and retention of individuals entering nursing-related careers to address healthcare worker shortages.",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "116,954",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 97,
    "location": {
      "type": "Point",
      "coordinates": [
        -76.1804,
        42.60222
      ]
    },
    "link": ""
  },
  {
    "counties": [
      2,
      5,
      6
    ],
    "sponsor": "DCMO BOCES",
    "category": "Workforce / Education Development",
    "name": "Turning Businesses into Classrooms",
    "description": "Incentivize employers to work with educators to improve workplace preparation using plans and onboarding strategies.",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "112,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.521798,
        42.584968
      ]
    },
    "link": "https://www.thedailystar.com/news/local_news/dcmo-boces-awards-grant-to-arc-otsego/article_9acedeb1-979c-5590-8d62-b3d474659409.html"
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Waverly Central School District",
    "category": "Workforce / Education Development",
    "name": "Waverly Center for Innovative Studies",
    "description": "Prepare students for occupations with local technology-focused businesses.",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "149,757",
    "business_served": 7,
    "jobs_created": "",
    "workforce_served": 108,
    "location": {
      "type": "Point",
      "coordinates": [
        -76.53287,
        42.01319
      ]
    },
    "link": "https://www.mytwintiers.com/news-cat/top-stories/waverly-central-school-district-receives-federal-aid-for-its-innovation-center-in-the-twin-tiers/"
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Whitney Point Central School District",
    "category": "Workforce / Education Development",
    "name": "Whitney Point EAGLES",
    "description": "Prepare at-risk youth at Whitney Point High School for success in the workplace through acquisition of \"hard\" and \"soft\" skills.",
    "year_awarded": 2021,
    "investor": "ARC",
    "total_amount_awarded": "55,354",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 23,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9741717,
        42.338737
      ]
    },
    "link": ""
  },
  {
    "counties": [
      4,
      5,
      6
    ],
    "sponsor": "DCMO BOCES",
    "category": "Workforce / Education Development",
    "name": "Career Destinations - Connecting Students to Local Jobs and Careers",
    "description": "Prepare students to pursue local higher education and employment with employers identified as Major Industry Clusters (Advanced Manufacturing, Agriculture, Healthcare, and Business).",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "99,817",
    "business_served": 56,
    "jobs_created": "",
    "workforce_served": 763,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.521798,
        42.584968
      ]
    },
    "link": "https://www.dcmoboces.com/CareerDestinations1.aspx"
  },
  {
    "counties": [
      3
    ],
    "sponsor": "Ithaca Area Economic Development",
    "category": "Asset / Infrastructure Development",
    "name": "Cayuga Data Juice - Broadband Connectivity",
    "description": "Build fiber broadband trunk extension that spans from Ithaca to the recently retired Cayuga coal plant in Lansing.",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "404,170",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.493208,
        42.4392175
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Economic Development",
    "name": "Economic Development Project Portfolio",
    "description": "Develop a Regional Opportunity Zone Portfolio for 19 designated Opportunity Zones across the 8 counties with Planning teams and Economic Development Professionals.",
    "year_awarded": 2020,
    "investor": "ARC / EDA",
    "total_amount_awarded": "217,658",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.91316,
        42.09969
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Asset / Infrastructure Development",
    "name": "Energy Infrastructure Assessment: Addressing Energy Needs",
    "description": "Assess and develop strategies to support established & start-up companies in the Clean Energy Industry across the Southern Tier.",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.91316,
        42.09969
      ]
    },
    "link": "https://southerntier8.org/regional-news/clean-energy-industry-collaboration-partnership-2021"
  },
  {
    "counties": [
      3
    ],
    "sponsor": "Cornell University",
    "category": "Community Development",
    "name": "Improving Maple Technology and Syrup Quality",
    "description": "Enhance Cornell College of Agriculture & Life Sciences' Maple Syrup Laboratory with specific equipment needed for research and extension programs that advance the growth and profitability of the ARC's region's maple products industry.",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "75,000",
    "business_served": 740,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.46252,
        42.43804
      ]
    },
    "link": ""
  },
  {
    "counties": [
      7
    ],
    "sponsor": "JM Murray",
    "category": "Economic Development",
    "name": "JM Murray Modernizing Manufacturing Operations",
    "description": "Establish liquid compounding services that will result in cost reductions, job creation, and increase revenues needed to fund the services for individuals with disabilities.",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": 1,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.222214,
        42.567982
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Broome-Tioga Workforce",
    "category": "Workforce / Education Development",
    "name": "Opportunity Impact Program",
    "description": "Train and secure sustained employment for unemployed and underemployed residents of Broome County who experience barriers to employment such as former incarceration or substance use disorder.",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": 10,
    "jobs_created": "",
    "workforce_served": 85,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.97349,
        42.13069
      ]
    },
    "link": "https://wnbf.com/bt-workforce-holding-a-drive-thru-job-fair/"
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Alternatives Impact",
    "category": "Workforce / Education Development",
    "name": "SEEDing Economic Development in Tompkins County",
    "description": "Provide business loans, training, and technical assistance to entrepreneurs from communities under-represented.",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "146,730",
    "business_served": 10,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.510427,
        42.439466
      ]
    },
    "link": "https://twitter.com/CityIthacaED/status/1422630547495571462"
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Broome County Council of Churches",
    "category": "Workforce / Education Development",
    "name": "The Northside Market",
    "description": "Provide a workforce training program for a grocery store in a \"food desert\" (expanding the budgets of those in poverty while encouraging healthy habits, providing the dignity of food access, and being a fully integrated community hub.)",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": 10,
    "workforce_served": 2,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.90569,
        42.10775
      ]
    },
    "link": "https://wskg.org/northside-binghamton-grocery-store-serves-thousands-in-first-six-months/"
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Economic Development",
    "name": "Tier Energy Network",
    "description": "Develop an Industry Cluster Strategy to support Regional Clean Energy sector growth",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "65,000",
    "business_served": 1,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.91316,
        42.09969
      ]
    },
    "link": "https://southerntier8.org/regional-news/thanks-to-tier-energy-network-for-the-clean-energy-industry-cluster-study"
  },
  {
    "counties": [
      7
    ],
    "sponsor": "YWCA Cortland",
    "category": "Community Development",
    "name": "YWCA Child Care Center",
    "description": "Support additional working families, businesses, and retaining employment for early childhood professionals.",
    "year_awarded": 2020,
    "investor": "ARC",
    "total_amount_awarded": "91,923",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.1813768,
        42.5983327
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Triple Cities Makerspace",
    "category": "Workforce / Education Development",
    "name": "Advanced Manufacturing and High-Technology Education",
    "description": "Launch a pilot workforce STEM-based training program in collaboration with high-tech manufacturers.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": 6,
    "jobs_created": "",
    "workforce_served": 37,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.908972,
        42.105748
      ]
    },
    "link": "https://news.sunybroome.edu/buzz/what-is-triple-cities-makerspace-check-out-a-free-workshop-on-may-2/"
  },
  {
    "counties": [
      2,
      5,
      6
    ],
    "sponsor": "Milford Central School District",
    "category": "Workforce / Education Development",
    "name": "CORE Transformative Workforce",
    "description": "Launch a micro-credentialing platform focused on STEM skills and careers for schools in Chenango, Delaware, and Otsego Counties.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "83,000",
    "business_served": 14,
    "jobs_created": "",
    "workforce_served": 231,
    "location": {
      "type": "Point",
      "coordinates": [
        -74.95165,
        42.589952
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Hartwick College",
    "category": "Workforce / Education Development",
    "name": "Hartwick College Grain Innovation Center",
    "description": "Launch the new Hartwick College Grain Innovation Center.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "131,925",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.0703117,
        42.4603772
      ]
    },
    "link": "https://www.thedailystar.com/news/local_news/hartwick-names-new-center-for-craft-food-beverage-director/article_656c01fe-27be-59ac-bd2f-efe7766675c9.html"
  },
  {
    "counties": [
      7
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Community Development",
    "name": "Innovative Readiness Training: value of medical services",
    "description": "Provide medical, dental, optical, and veterinary services to the Cortland County residents.",
    "year_awarded": 2019,
    "investor": "IRT",
    "total_amount_awarded": "768,309",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 2477,
    "location": {
      "type": "Point",
      "coordinates": [
        -76.17779,
        42.63873
      ]
    },
    "link": "https://irt.defense.gov/Missions-Archive-2019/"
  },
  {
    "counties": [
      2
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Community Development",
    "name": "Innovative Readiness Training: value of medical services",
    "description": "Provide medical, dental, optical, and veterinary services to the Cortland County residents.",
    "year_awarded": 2019,
    "investor": "IRT",
    "total_amount_awarded": "370,573",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 1131,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.523781,
        42.531219
      ]
    },
    "link": "https://www.co.chenango.ny.us/planning/annualreports/2019 Annual Report.pdf"
  },
  {
    "counties": [
      1,
      4
    ],
    "sponsor": "Cornell Cooperative Extension of Tompkins County",
    "category": "Asset / Infrastructure Development",
    "name": "Monitoring Energy and Water Through an Open Source Internet of Things",
    "description": "Integrate of an Internet of Things data network to remotely assess and monitor energy usage of municipal buildings.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "99,980",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.50345,
        42.45051
      ]
    },
    "link": "https://statetechmagazine.com/article/2020/10/cornell-works-public-internet-things-network-new-york"
  },
  {
    "counties": [
      8
    ],
    "sponsor": "Village of Schoharie",
    "category": "Asset / Infrastructure Development",
    "name": "Revitalizing Schoharie with a Waterfront Multi Use Trail",
    "description": "Construct a waterfront multi-use trail along the Schoharie Creek linking downtown to larger recreational trails.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.309029,
        42.67223
      ]
    },
    "link": "https://www.theschoharienews.com/2014/12/county-receives-150k-for-multi-use-trail.html"
  },
  {
    "counties": [
      2,
      5
    ],
    "sponsor": "Oxford Academy and Central Schools",
    "category": "Workforce / Education Development",
    "name": "RoboRAVE",
    "description": "Expand RoboRAVE International, a robotics education and competition program, for students and teachers in Delaware and Chenango Counties",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "30,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 162,
    "location": {
      "type": "Point",
      "coordinates": [
        -75.59685,
        42.44012
      ]
    },
    "link": "https://www.evesun.com/news/stories/2019-04-09/31169/Over-300-people-attend-RoboRAVE-in-Oxford"
  },
  {
    "counties": [
      7,
      4,
      3
    ],
    "sponsor": "Alcohol & Drug Council of Tompkins County",
    "category": "Workforce / Education Development",
    "name": "Strong, Healthy Workforce for the Southern Tier",
    "description": "Develop a workforce program to expand opportunities for behavioral health practitioners, and provide \"soft\" skills for entry level jobs.",
    "year_awarded": 2019,
    "investor": "WORC",
    "total_amount_awarded": "566,521",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.4964593,
        42.4383601
      ]
    },
    "link": "https://southerntier8.org/regional-news/workforce-opportunity-for-rural-communities-worc-congratulations-to-the-council-research-foundation"
  },
  {
    "counties": [
      7,
      4,
      3
    ],
    "sponsor": "Groundswell Center for Local Food and Farming",
    "category": "Economic Development",
    "name": "The Groundswell Center Farm Business Incubator Project",
    "description": "Provide equipment to assist beginning farmers in become viable business operators.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "113,196",
    "business_served": 41,
    "jobs_created": 16,
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.5056,
        42.43969
      ]
    },
    "link": "https://www.ithaca.com/news/ithaca/groundswell-center-wins-grant-to-expand-incubation-program/article_44b330aa-de04-11e9-8714-7f26ded401ce.html"
  },
  {
    "counties": [
      3
    ],
    "sponsor": "Town of Newfield",
    "category": "Asset / Infrastructure Development",
    "name": "Town of Newfield Drinking Water Supply Source Study",
    "description": "Develop a preliminary engineering report to examine two drinking water source supply alternatives.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "50,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.590584,
        42.36211
      ]
    },
    "link": ""
  },
  {
    "counties": [
      5,
      6,
      8
    ],
    "sponsor": "Center for Agricultural Development and Entrepreneurship (CADE)",
    "category": "Shared Services / Planning",
    "name": "Vision 2050: NYS as the Northeast's Leading Foodshed",
    "description": "Conduct an 18-month research study for Otsego, Schoharie, and Delaware County stakeholders on how to scale agricultural production by 2050.",
    "year_awarded": 2019,
    "investor": "ARC",
    "total_amount_awarded": "111,284",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.0635299,
        42.4590716
      ]
    },
    "link": "https://www.thedailystar.com/news/local_news/farmer-survey-aims-to-shape-future-of-food-system-in-new-york/article_58861138-1dd6-5c3e-8b84-84eb6fbaefdc.html"
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Broome County",
    "category": "Asset / Infrastructure Development",
    "name": "Chugnut Trail Riverfront Improvements",
    "description": "Construction of an extension to an existing one-mile trail connecting the Village of Endicott and the Town of Union.",
    "year_awarded": 2018,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9108412,
        42.0965225
      ]
    },
    "link": ""
  },
  {
    "counties": [
      4,
      3
    ],
    "sponsor": "Southern Tier Network",
    "category": "Asset / Infrastructure Development",
    "name": "Creating a Diverse, Redundant and Resilient High Capacity Fiber Network",
    "description": "Install fiber redundancy loops in strategic locations throughout the Southern Tier area of New York, creating a more resilient and less vulnerable fiber network in the region.",
    "year_awarded": 2018,
    "investor": "ARC / EDA",
    "total_amount_awarded": "3,105,187",
    "business_served": 29,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -77.0543983,
        42.1422675
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1
    ],
    "sponsor": "Binghamton University",
    "category": "Economic Development",
    "name": "Koffman Southern Tier Incubator",
    "description": "Establish the Koffman Southern Tier Incubator, as a business incubator and start-up workspace, to create and develop transformational, innovative products and ideas, provide resources to grow startup companies, offering office and lab space, business mentoring by subject matter experts and strategic programs (In-person & virtually).",
    "year_awarded": 2018,
    "investor": "EDA",
    "total_amount_awarded": "2,000,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9077334,
        42.0977048
      ]
    },
    "link": "https://www.pressconnects.com/story/news/local/2018/04/11/binghamton-universitys-southern-tier-clean-energy-incubator-opens/508054002/"
  },
  {
    "counties": [
      5,
      6,
      8
    ],
    "sponsor": "ONC BOCES",
    "category": "Workforce / Education Development",
    "name": "Otsego Area Mechatronics Lab",
    "description": "Develop a two-year Mechatronics/Robotics program for high school students and adult students.",
    "year_awarded": 2018,
    "investor": "ARC",
    "total_amount_awarded": "75,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 4,
    "location": {
      "type": "Point",
      "coordinates": [
        -74.9215762,
        42.5889467
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1
    ],
    "sponsor": "City of Binghamton",
    "category": "Asset / Infrastructure Development",
    "name": "Susquehanna and Chenango Riverfront Improvements",
    "description": "Construct walkways, access drives, docks, launches, restrooms, storage structures, fountains, signage and a boathouse on the Susquehanna and Chenango Rivers.",
    "year_awarded": 2018,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.911832,
        42.0962304
      ]
    },
    "link": "https://visitbinghamton.org/listings/binghamton-river-trail/"
  },
  {
    "counties": [
      1,
      5
    ],
    "sponsor": "Delaware County",
    "category": "Shared Services / Planning",
    "name": "Upper Delaware River Management Plan: Phase 2",
    "description": "Develop a stream corridor management plan, including staffing, engineering services and a public education campaign.",
    "year_awarded": 2018,
    "investor": "ARC",
    "total_amount_awarded": "130,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -74.9172413349151,
        42.2780192426922
      ]
    },
    "link": ""
  },
  {
    "counties": [
      2
    ],
    "sponsor": "Chenango County IDA",
    "category": "Asset / Infrastructure Development",
    "name": "Utica Main Line Rail Rehabilitation",
    "description": "Repair the flood-damaged Utica Main Line rail system that runs 45.5 miles through the county, from the southern part of Greene to Earlville.",
    "year_awarded": 2018,
    "investor": "EDA",
    "total_amount_awarded": "4,718,017",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.5234529,
        42.5305981
      ]
    },
    "link": "https://www.rtands.com/freight/shortline-regional/eda-awards-47-million-for-utica-main-line-revitalization/"
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Tioga Opportunities Inc. (Community Care Network of Nichols)",
    "category": "Community Development",
    "name": "Volunteer Transportation Program",
    "description": "Expand volunteer medical transportation services to residents of the villages of Owego and Waverly.",
    "year_awarded": 2018,
    "investor": "ARC",
    "total_amount_awarded": "68,626",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.3698642,
        42.0164399
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Binghamton University",
    "category": "Economic Development",
    "name": "Center for International Business Advancement",
    "description": "Design and implementation of a program to coach small and medium-sized firms from the Southern Tier in strategies to expand their markets overseas.",
    "year_awarded": 2017,
    "investor": "ARC",
    "total_amount_awarded": "125,961",
    "business_served": 12,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9225105,
        42.0965171
      ]
    },
    "link": ""
  },
  {
    "counties": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "sponsor": "Hartwick College",
    "category": "Economic Development",
    "name": "Expanding the Hartwick Center for Craft Food and Beverage: Value Added Grains and Agricultural Products",
    "description": "Establish a Malting Barley Quality Laboratory, to provide testing for malting barley and other food grains for regional farmers.",
    "year_awarded": 2017,
    "investor": "ARC",
    "total_amount_awarded": "83,300",
    "business_served": 307,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.0703117,
        42.4603772
      ]
    },
    "link": ""
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Tioga County Public Health",
    "category": "Community Development",
    "name": "Tioga County Mobile Dental Services",
    "description": "Expand affordable dental services to low and moderate income residents through the purchase of a custom-built mobile dental unit.",
    "year_awarded": 2017,
    "investor": "ARC",
    "total_amount_awarded": "150,000",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 3885,
    "location": {
      "type": "Point",
      "coordinates": [
        -76.2637435,
        42.1415849
      ]
    },
    "link": "http://www.owegopennysaver.com/PS/2019/04/14/new-tioga-smiles-mobile-dental-unit-unveiled/"
  },
  {
    "counties": [
      1,
      7,
      4
    ],
    "sponsor": "Cornell Cooperative Extension of Broome County",
    "category": "Economic Development",
    "name": "Building the Market through Value-Added Production",
    "description": "Start-up investment for the operation of a new shared-use kitchen for regional food-based business use.",
    "year_awarded": 2016,
    "investor": "ARC",
    "total_amount_awarded": "40,050.00",
    "business_served": 110,
    "jobs_created": 13,
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -75.9055,
        42.12871
      ]
    },
    "link": "https://events.cornell.edu/event/commercial_kitchen_open_house"
  },
  {
    "counties": [
      4
    ],
    "sponsor": "Tioga County Council on the Arts",
    "category": "Community Development",
    "name": "Creative Tioga Arts Trail",
    "description": "Establish the Tioga Arts and Agricultural Trail offering guided tours of art studios and agricultural entrepreneurs.",
    "year_awarded": 2016,
    "investor": "ARC",
    "total_amount_awarded": "28,385",
    "business_served": 176,
    "jobs_created": "",
    "workforce_served": "",
    "location": {
      "type": "Point",
      "coordinates": [
        -76.2612431,
        42.1024027
      ]
    },
    "link": "www.owegopennysaver.com/PS/2017/07/03/tioga-arts-and-agriculture-trail-launched-fall-tour-announced/"
  },
  {
    "counties": [
      7
    ],
    "sponsor": "Southern Tier 8 Regional Board",
    "category": "Community Development",
    "name": "Innovative Readiness Training: Healthy Cortland 2016",
    "description": "Provide medical, dental, optical, and veterinary services to Cortland County residents.",
    "year_awarded": 2016,
    "investor": "IRT",
    "total_amount_awarded": "851,426",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 1807,
    "location": {
      "type": "Point",
      "coordinates": [
        -76.17779,
        42.63873
      ]
    },
    "link": "https://www.dvidshub.net/news/204314/homer-mayor-visits-healthy-cortlands-no-cost-medical-event"
  },
  {
    "counties": [
      5
    ],
    "sponsor": "Margaretville Hospital",
    "category": "Community Development",
    "name": "School-Based Mental Health Treatment Services in Delaware County",
    "description": "Provide school-based mental health services for more than 180 young people in Delaware County.",
    "year_awarded": 2016,
    "investor": "ARC",
    "total_amount_awarded": "94,345",
    "business_served": "",
    "jobs_created": "",
    "workforce_served": 249,
    "location": {
      "type": "Point",
      "coordinates": [
        -74.64193,
        42.14668
      ]
    },
    "link": "https://www.poughkeepsiejournal.com/story/sponsor-story/mid-hudson-regional-hospital/2018/05/15/wmchealth-telepsychiatry/611120002/"
  }
])
async function createProjects() {
    const result = await projects.value.map(createProject)
    // console.log(result)
}
async function createProject(data) {
    let cleanData = data 
    let counties = data.counties
    // console.log(data.counties)
    // console.log(data)
    delete cleanData.counties
    // console.log(cleanData)
    
    const result = await $directus.request($createItem('projects', cleanData));
    // console.log(result);
    await queryProjectCounties(result.id,counties)
}

async function queryProjectCounties(item, counties) {
    console.log(counties)
    counties.map(county => {
        createProjectCounties(item, county)
    })
   
}
async function createProjectCounties(item, county) {
    console.log(county)
    const data = {
        projects_id: item,
        counties_id: county
    }
    const result = await $directus.request($createItem('projects_counties', data));
    console.log(result);
}

</script>
<template>
    <button @click="createProjects">Create Projects</button>
</template>
<style lang="postcss"></style>