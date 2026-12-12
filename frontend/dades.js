// Dades d'exemple (les mateixes que frontend/public/mock/ del repositori).
// Les pàgines les llegeixen d'aquí perquè el Chrome no deixa llegir .json en obrir un .html amb doble clic.
window.DADES = {
 "alerts": {
  "_mock": true,
  "items": [
   {
    "id": "AL-1",
    "type": "critical",
    "priority": 1,
    "title": "No hi ha agenda vàlida per al PET (E06)",
    "cause": "PET bloquejat de l'1/2 al 31/3",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "participant_ids": [
     "P001",
     "P002",
     "P003",
     "P004",
     "P005",
     "P006",
     "P007",
     "P008",
     "P009",
     "P010"
    ],
    "proposal_id": "PR-013",
    "created_at": "2027-02-01T08:05",
    "status": "open"
   },
   {
    "id": "AL-2",
    "type": "pending_validation",
    "priority": 2,
    "title": "Proposta per l'avaria de la RM (E01)",
    "cause": "RM01 fora de servei el 2/2 de 09:00 a 13:00",
    "resource_ids": [
     "RM01"
    ],
    "participant_ids": [
     "P001"
    ],
    "proposal_id": "PR-012",
    "created_at": "2027-02-01T12:05",
    "status": "open"
   },
   {
    "id": "AL-3",
    "type": "preventive",
    "priority": 3,
    "title": "Capacitat de PET justa al febrer",
    "cause": "La demanda de PET de selecció és propera a les franges lliures",
    "resource_ids": [
     "PET01"
    ],
    "participant_ids": [
     "P007",
     "P008",
     "P009",
     "P010"
    ],
    "proposal_id": null,
    "created_at": "2027-01-31T08:00",
    "status": "open"
   },
   {
    "id": "AL-4",
    "type": "operational",
    "priority": 4,
    "title": "Disponibilitat de març sense actualitzar (Neuropsicologia)",
    "cause": "La secció no ha publicat les franges de març (E08)",
    "resource_ids": [
     "NPS01",
     "NPS02"
    ],
    "participant_ids": [],
    "proposal_id": null,
    "created_at": "2027-01-31T08:00",
    "status": "open"
   }
  ]
 },
 "appointments_week": {
  "_mock": true,
  "from": "2027-02-01",
  "to": "2027-02-07",
  "items": [
   {
    "id": "AP001",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A01",
    "activity_name": "Consentiment informat",
    "date": "2027-02-01",
    "start": "09:00",
    "end": "09:30",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP101",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A03",
    "activity_name": "Constants i extracció",
    "date": "2027-02-01",
    "start": "09:40",
    "end": "10:10",
    "resource_ids": [
     "INF01",
     "BOX01"
    ],
    "location": {
     "building": "A",
     "room": "Box infermeria 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP102",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-02-01",
    "start": "10:20",
    "end": "11:05",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP002",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A05",
    "activity_name": "RM cerebral",
    "date": "2027-02-02",
    "start": "09:00",
    "end": "09:50",
    "resource_ids": [
     "RM01",
     "RM_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala RM"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP103",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A06",
    "activity_name": "PET amiloide",
    "date": "2027-02-03",
    "start": "08:00",
    "end": "10:00",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala PET"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP201",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A01",
    "activity_name": "Consentiment informat",
    "date": "2027-02-03",
    "start": "09:00",
    "end": "09:30",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP202",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A03",
    "activity_name": "Constants i extracció",
    "date": "2027-02-03",
    "start": "09:40",
    "end": "10:10",
    "resource_ids": [
     "INF01",
     "BOX01"
    ],
    "location": {
     "building": "A",
     "room": "Box infermeria 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP203",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-02-03",
    "start": "10:20",
    "end": "11:05",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP104",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A04",
    "activity_name": "Avaluació neuropsicològica",
    "date": "2027-02-04",
    "start": "09:00",
    "end": "10:15",
    "resource_ids": [
     "NPS02",
     "NPSALA01"
    ],
    "location": {
     "building": "A",
     "room": "Sala neuropsicologia 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP204",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A05",
    "activity_name": "RM cerebral",
    "date": "2027-02-04",
    "start": "09:00",
    "end": "09:50",
    "resource_ids": [
     "RM01",
     "RM_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala RM"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP105",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A07",
    "activity_name": "PET tau",
    "date": "2027-02-05",
    "start": "08:00",
    "end": "10:00",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala PET"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP205",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A06",
    "activity_name": "PET amiloide",
    "date": "2027-02-05",
    "start": "08:00",
    "end": "10:00",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala PET"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP106",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A08",
    "activity_name": "Validació elegibilitat / autorització simulada",
    "date": "2027-02-05",
    "start": "10:30",
    "end": "10:50",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP206",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A04",
    "activity_name": "Avaluació neuropsicològica",
    "date": "2027-02-05",
    "start": "10:30",
    "end": "11:45",
    "resource_ids": [
     "NPS02",
     "NPSALA01"
    ],
    "location": {
     "building": "A",
     "room": "Sala neuropsicologia 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP107",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A10",
    "activity_name": "Tancament de visita i revisió",
    "date": "2027-02-05",
    "start": "11:00",
    "end": "11:20",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP207",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A08",
    "activity_name": "Validació elegibilitat / autorització simulada",
    "date": "2027-02-07",
    "start": "10:30",
    "end": "10:50",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP208",
    "participant_id": "P002",
    "visit_id": "S",
    "activity_id": "A10",
    "activity_name": "Tancament de visita i revisió",
    "date": "2027-02-07",
    "start": "11:00",
    "end": "11:20",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   }
  ]
 },
 "changelog": {
  "_mock": true,
  "items": [
   {
    "id": "LOG-3",
    "at": "2027-02-01T12:10",
    "actor": "coord",
    "role": "coord",
    "entity": {
     "type": "appointment",
     "id": "AP002"
    },
    "before": {
     "date": "2027-02-02",
     "start": "09:00"
    },
    "after": {
     "date": "2027-02-03",
     "start": "10:20"
    },
    "reason": "E01 · Avaria RM01",
    "validation": "approved",
    "proposal_id": "PR-012"
   },
   {
    "id": "LOG-2",
    "at": "2027-01-31T18:20",
    "actor": "P001",
    "role": "participant",
    "entity": {
     "type": "request",
     "id": "SOL-1"
    },
    "before": null,
    "after": {
     "type": "change",
     "appointment_id": "AP001"
    },
    "reason": "Sol·licitud de canvi des del mòbil",
    "validation": "pending",
    "proposal_id": "PR-014"
   },
   {
    "id": "LOG-1",
    "at": "2027-01-31T09:30",
    "actor": "coord",
    "role": "coord",
    "entity": {
     "type": "proposal",
     "id": "PR-011"
    },
    "before": null,
    "after": {
     "status": "approved",
     "profile": "min_days"
    },
    "reason": "Planificació conjunta inicial",
    "validation": "approved",
    "proposal_id": "PR-011"
   }
  ]
 },
 "incident_E01_created": {
  "_mock": true,
  "incident": {
   "id": "E01",
   "type": "BLOCK_RESOURCE",
   "target_id": "RM01",
   "date_from": "2027-02-02",
   "date_to": "2027-02-02",
   "start": "09:00",
   "end": "13:00",
   "description": "Avaria RM: anul·lar AP002, alliberar reserva a RM i sala, bloquejar equip; replanificar",
   "status": "pending_validation"
  },
  "proposal": {
   "id": "PR-012",
   "created_at": "2027-02-01T12:05",
   "reason": {
    "type": "incident",
    "id": "E01",
    "text": "Avaria RM01 el 2027-02-02 de 09:00 a 13:00"
   },
   "status": "pending",
   "feasible": true,
   "alternatives": [
    {
     "profile": "min_days",
     "label": "Menys dies a l'hospital",
     "recommended": true,
     "metrics": {
      "changed": 1,
      "participants_affected": 1,
      "resources_affected": 2,
      "max_days": 7,
      "avg_days": 6.4,
      "total_days": 64,
      "avg_wait_min": 102,
      "in_window_pct": 100,
      "max_d0_deviation_days": 0,
      "per_participant": [
       {
        "participant_id": "P001",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-15"
       },
       {
        "participant_id": "P002",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-17"
       },
       {
        "participant_id": "P003",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-22"
       },
       {
        "participant_id": "P004",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-24"
       },
       {
        "participant_id": "P005",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-03-01"
       },
       {
        "participant_id": "P006",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-03"
       },
       {
        "participant_id": "P007",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-08"
       },
       {
        "participant_id": "P008",
        "days": 6,
        "wait_min": 135,
        "d0": "2027-03-10"
       },
       {
        "participant_id": "P009",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-15"
       },
       {
        "participant_id": "P010",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-17"
       }
      ]
     },
     "diff": [
      {
       "appointment_id": "AP002",
       "participant_id": "P001",
       "visit_id": "S",
       "activity_id": "A05",
       "action": "move",
       "before": {
        "date": "2027-02-02",
        "start": "09:00",
        "end": "09:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       },
       "after": {
        "date": "2027-02-03",
        "start": "10:20",
        "end": "11:10",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       }
      }
     ]
    },
    {
     "profile": "earliest",
     "label": "El més aviat possible",
     "recommended": false,
     "metrics": {
      "changed": 1,
      "participants_affected": 1,
      "resources_affected": 2,
      "max_days": 7,
      "avg_days": 6.5,
      "total_days": 65,
      "avg_wait_min": 102,
      "in_window_pct": 100,
      "max_d0_deviation_days": 0,
      "per_participant": [
       {
        "participant_id": "P001",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-15"
       },
       {
        "participant_id": "P002",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-17"
       },
       {
        "participant_id": "P003",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-22"
       },
       {
        "participant_id": "P004",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-24"
       },
       {
        "participant_id": "P005",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-03-01"
       },
       {
        "participant_id": "P006",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-03"
       },
       {
        "participant_id": "P007",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-08"
       },
       {
        "participant_id": "P008",
        "days": 6,
        "wait_min": 135,
        "d0": "2027-03-10"
       },
       {
        "participant_id": "P009",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-15"
       },
       {
        "participant_id": "P010",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-17"
       }
      ]
     },
     "diff": [
      {
       "appointment_id": "AP002",
       "participant_id": "P001",
       "visit_id": "S",
       "activity_id": "A05",
       "action": "move",
       "before": {
        "date": "2027-02-02",
        "start": "09:00",
        "end": "09:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       },
       "after": {
        "date": "2027-02-02",
        "start": "13:00",
        "end": "13:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       }
      }
     ]
    },
    {
     "profile": "min_changes",
     "label": "Menys canvis",
     "recommended": false,
     "metrics": {
      "changed": 1,
      "participants_affected": 1,
      "resources_affected": 2,
      "max_days": 7,
      "avg_days": 6.5,
      "total_days": 65,
      "avg_wait_min": 102,
      "in_window_pct": 100,
      "max_d0_deviation_days": 0,
      "per_participant": [
       {
        "participant_id": "P001",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-15"
       },
       {
        "participant_id": "P002",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-17"
       },
       {
        "participant_id": "P003",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-22"
       },
       {
        "participant_id": "P004",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-24"
       },
       {
        "participant_id": "P005",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-03-01"
       },
       {
        "participant_id": "P006",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-03"
       },
       {
        "participant_id": "P007",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-08"
       },
       {
        "participant_id": "P008",
        "days": 6,
        "wait_min": 135,
        "d0": "2027-03-10"
       },
       {
        "participant_id": "P009",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-15"
       },
       {
        "participant_id": "P010",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-17"
       }
      ]
     },
     "diff": [
      {
       "appointment_id": "AP002",
       "participant_id": "P001",
       "visit_id": "S",
       "activity_id": "A05",
       "action": "move",
       "before": {
        "date": "2027-02-02",
        "start": "09:00",
        "end": "09:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       },
       "after": {
        "date": "2027-02-04",
        "start": "10:30",
        "end": "11:20",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       }
      }
     ]
    }
   ],
   "infeasibility": null,
   "resolved": null
  }
 },
 "incident_E06_created": {
  "_mock": true,
  "incident": {
   "id": "E06",
   "type": "BLOCK_GROUP",
   "target_id": "PET",
   "date_from": "2027-02-01",
   "date_to": "2027-03-31",
   "start": "08:00",
   "end": "14:00",
   "description": "Bloquejar totes les franges PET del període inclusiu: detectar saturació obligatòria",
   "status": "pending_validation"
  },
  "proposal": {
   "id": "PR-013",
   "created_at": "2027-02-01T08:05",
   "reason": {
    "type": "incident",
    "id": "E06",
    "text": "Totes les franges PET bloquejades de l'1 de febrer al 31 de març"
   },
   "status": "pending",
   "feasible": false,
   "alternatives": [],
   "infeasibility": {
    "cause": "No hi ha cap franja de PET dins de les finestres de selecció. El PET amiloide (A06) és obligatori a S.",
    "blocking": {
     "resources": [
      "PET01",
      "PET_SALA"
     ],
     "rules": [
      "R02-window-S"
     ]
    },
    "affected": [
     "P001",
     "P002",
     "P003",
     "P004",
     "P005",
     "P006",
     "P007",
     "P008",
     "P009",
     "P010"
    ],
    "suggestions": [
     "Habilitar franges extraordinàries de PET",
     "Valorar un altre equip PET autoritzat"
    ]
   },
   "resolved": null
  }
 },
 "meta": {
  "_mock": true,
  "today": "2027-01-31",
  "roles": [
   {
    "id": "coord",
    "label": "Coordinació"
   },
   {
    "id": "section:imatge",
    "label": "Secció · Imatge"
   },
   {
    "id": "section:infermeria",
    "label": "Secció · Infermeria"
   },
   {
    "id": "section:neurologia",
    "label": "Secció · Neurologia"
   },
   {
    "id": "section:neuropsicologia",
    "label": "Secció · Neuropsicologia"
   },
   {
    "id": "participant:P001",
    "label": "Participant · P001"
   },
   {
    "id": "participant:P002",
    "label": "Participant · P002"
   },
   {
    "id": "participant:P003",
    "label": "Participant · P003"
   },
   {
    "id": "participant:P004",
    "label": "Participant · P004"
   },
   {
    "id": "participant:P005",
    "label": "Participant · P005"
   },
   {
    "id": "participant:P006",
    "label": "Participant · P006"
   },
   {
    "id": "participant:P007",
    "label": "Participant · P007"
   },
   {
    "id": "participant:P008",
    "label": "Participant · P008"
   },
   {
    "id": "participant:P009",
    "label": "Participant · P009"
   },
   {
    "id": "participant:P010",
    "label": "Participant · P010"
   }
  ]
 },
 "notifications": {
  "_mock": true,
  "items": [
   {
    "id": "NOT-2",
    "to": "P001",
    "channel": "sms",
    "at": "2027-02-01T12:10",
    "text": "AssaigHub: la teva RM s'ha mogut al dimecres 3/2 a les 10:20 (edifici B)."
   },
   {
    "id": "NOT-1",
    "to": "P001",
    "channel": "sms",
    "at": "2027-01-31T10:00",
    "text": "AssaigHub: recordatori de la cita de dilluns 1/2 a les 09:00 (Consulta 1, edifici A)."
   }
  ]
 },
 "participant_P001": {
  "_mock": true,
  "participant": {
   "id": "P001",
   "study_id": "NEURO-RUTA-02",
   "d0_preferred": "2027-02-15",
   "d0_min": "2027-02-13",
   "d0_max": "2027-02-18",
   "attributes": {
    "accepta_tau": true,
    "elegible_tau": true
   },
   "max_active_min_day": 240,
   "needs_companion_nps": false,
   "status": "screening",
   "preference": "Preferir concentrar visites",
   "availability": [
    {
     "weekday": 1,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 2,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 3,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 4,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 5,
     "start": "08:00",
     "end": "15:00"
    }
   ]
  },
  "d0": "2027-02-15",
  "windows": [
   {
    "visit_id": "S",
    "name": "Selecció",
    "from": "2027-01-18",
    "to": "2027-02-14",
    "status": "scheduled"
   },
   {
    "visit_id": "B",
    "name": "Basal",
    "from": "2027-02-13",
    "to": "2027-02-17",
    "status": "scheduled"
   },
   {
    "visit_id": "W4",
    "name": "Setmana 4",
    "from": "2027-03-11",
    "to": "2027-03-19",
    "status": "pending"
   },
   {
    "visit_id": "W8",
    "name": "Setmana 8",
    "from": "2027-04-08",
    "to": "2027-04-16",
    "status": "pending"
   },
   {
    "visit_id": "W12",
    "name": "Setmana 12",
    "from": "2027-05-03",
    "to": "2027-05-17",
    "status": "pending"
   },
   {
    "visit_id": "W16",
    "name": "Setmana 16",
    "from": "2027-05-31",
    "to": "2027-06-14",
    "status": "pending"
   },
   {
    "visit_id": "W20",
    "name": "Setmana 20",
    "from": "2027-06-28",
    "to": "2027-07-12",
    "status": "pending"
   },
   {
    "visit_id": "W24",
    "name": "Setmana 24",
    "from": "2027-07-23",
    "to": "2027-08-12",
    "status": "pending"
   }
  ],
  "appointments": [
   {
    "id": "AP001",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A01",
    "activity_name": "Consentiment informat",
    "date": "2027-02-01",
    "start": "09:00",
    "end": "09:30",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP101",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A03",
    "activity_name": "Constants i extracció",
    "date": "2027-02-01",
    "start": "09:40",
    "end": "10:10",
    "resource_ids": [
     "INF01",
     "BOX01"
    ],
    "location": {
     "building": "A",
     "room": "Box infermeria 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP102",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-02-01",
    "start": "10:20",
    "end": "11:05",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP002",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A05",
    "activity_name": "RM cerebral",
    "date": "2027-02-02",
    "start": "09:00",
    "end": "09:50",
    "resource_ids": [
     "RM01",
     "RM_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala RM"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP103",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A06",
    "activity_name": "PET amiloide",
    "date": "2027-02-03",
    "start": "08:00",
    "end": "10:00",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala PET"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP104",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A04",
    "activity_name": "Avaluació neuropsicològica",
    "date": "2027-02-04",
    "start": "09:00",
    "end": "10:15",
    "resource_ids": [
     "NPS02",
     "NPSALA01"
    ],
    "location": {
     "building": "A",
     "room": "Sala neuropsicologia 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP105",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A07",
    "activity_name": "PET tau",
    "date": "2027-02-05",
    "start": "08:00",
    "end": "10:00",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala PET"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP106",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A08",
    "activity_name": "Validació elegibilitat / autorització simulada",
    "date": "2027-02-05",
    "start": "10:30",
    "end": "10:50",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP107",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A10",
    "activity_name": "Tancament de visita i revisió",
    "date": "2027-02-05",
    "start": "11:00",
    "end": "11:20",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP108",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A03",
    "activity_name": "Constants i extracció",
    "date": "2027-02-15",
    "start": "08:00",
    "end": "08:30",
    "resource_ids": [
     "INF01",
     "BOX01"
    ],
    "location": {
     "building": "A",
     "room": "Box infermeria 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP109",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-02-15",
    "start": "08:40",
    "end": "09:25",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP110",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A08",
    "activity_name": "Validació elegibilitat / autorització simulada",
    "date": "2027-02-15",
    "start": "09:35",
    "end": "09:55",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP111",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A09",
    "activity_name": "Administració i observació simulades",
    "date": "2027-02-15",
    "start": "10:05",
    "end": "12:05",
    "resource_ids": [
     "INF02",
     "CAD01"
    ],
    "location": {
     "building": "A",
     "room": "Cadira infusió 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP112",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A04",
    "activity_name": "Avaluació neuropsicològica",
    "date": "2027-02-16",
    "start": "09:00",
    "end": "10:15",
    "resource_ids": [
     "NPS02",
     "NPSALA01"
    ],
    "location": {
     "building": "A",
     "room": "Sala neuropsicologia 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP113",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A10",
    "activity_name": "Tancament de visita i revisió",
    "date": "2027-02-16",
    "start": "10:30",
    "end": "10:50",
    "resource_ids": [
     "NEU01",
     "CON02"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 2"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP150",
    "participant_id": "P001",
    "visit_id": "W4",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-03-15",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP151",
    "participant_id": "P001",
    "visit_id": "W8",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-04-12",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP152",
    "participant_id": "P001",
    "visit_id": "W12",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-05-10",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP153",
    "participant_id": "P001",
    "visit_id": "W16",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-06-07",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP154",
    "participant_id": "P001",
    "visit_id": "W20",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-07-05",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP155",
    "participant_id": "P001",
    "visit_id": "W24",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-08-02",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   }
  ],
  "pending_results": [
   {
    "activity_id": "A05",
    "available_at": "2027-02-03T08:00"
   },
   {
    "activity_id": "A06",
    "available_at": "2027-02-04T08:00"
   }
  ],
  "requests": [
   {
    "id": "SOL-1",
    "participant_id": "P001",
    "type": "change",
    "appointment_id": "AP001",
    "message": "No puc venir dilluns al matí, podria ser un altre dia?",
    "created_at": "2027-01-31T18:20",
    "status": "pending",
    "proposal_id": "PR-014"
   }
  ],
  "history": [
   {
    "id": "LOG-1",
    "at": "2027-01-31T09:30",
    "actor": "coord",
    "role": "coord",
    "entity": {
     "type": "proposal",
     "id": "PR-011"
    },
    "before": null,
    "after": {
     "status": "approved",
     "profile": "min_days"
    },
    "reason": "Planificació conjunta inicial",
    "validation": "approved",
    "proposal_id": "PR-011"
   },
   {
    "id": "LOG-2",
    "at": "2027-01-31T18:20",
    "actor": "P001",
    "role": "participant",
    "entity": {
     "type": "request",
     "id": "SOL-1"
    },
    "before": null,
    "after": {
     "type": "change",
     "appointment_id": "AP001"
    },
    "reason": "Sol·licitud de canvi des del mòbil",
    "validation": "pending",
    "proposal_id": "PR-014"
   }
  ]
 },
 "participant_P001_self": {
  "_mock": true,
  "participant": {
   "id": "P001",
   "study_id": "NEURO-RUTA-02",
   "d0_preferred": "2027-02-15",
   "d0_min": "2027-02-13",
   "d0_max": "2027-02-18",
   "attributes": {
    "accepta_tau": true,
    "elegible_tau": true
   },
   "max_active_min_day": 240,
   "needs_companion_nps": false,
   "status": "screening",
   "preference": "Preferir concentrar visites",
   "availability": [
    {
     "weekday": 1,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 2,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 3,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 4,
     "start": "08:00",
     "end": "15:00"
    },
    {
     "weekday": 5,
     "start": "08:00",
     "end": "15:00"
    }
   ]
  },
  "d0": "2027-02-15",
  "windows": [
   {
    "visit_id": "S",
    "name": "Selecció",
    "from": "2027-01-18",
    "to": "2027-02-14",
    "status": "scheduled"
   },
   {
    "visit_id": "B",
    "name": "Basal",
    "from": "2027-02-13",
    "to": "2027-02-17",
    "status": "scheduled"
   },
   {
    "visit_id": "W4",
    "name": "Setmana 4",
    "from": "2027-03-11",
    "to": "2027-03-19",
    "status": "pending"
   },
   {
    "visit_id": "W8",
    "name": "Setmana 8",
    "from": "2027-04-08",
    "to": "2027-04-16",
    "status": "pending"
   },
   {
    "visit_id": "W12",
    "name": "Setmana 12",
    "from": "2027-05-03",
    "to": "2027-05-17",
    "status": "pending"
   },
   {
    "visit_id": "W16",
    "name": "Setmana 16",
    "from": "2027-05-31",
    "to": "2027-06-14",
    "status": "pending"
   },
   {
    "visit_id": "W20",
    "name": "Setmana 20",
    "from": "2027-06-28",
    "to": "2027-07-12",
    "status": "pending"
   },
   {
    "visit_id": "W24",
    "name": "Setmana 24",
    "from": "2027-07-23",
    "to": "2027-08-12",
    "status": "pending"
   }
  ],
  "appointments": [
   {
    "id": "AP001",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A01",
    "activity_name": "Consentiment informat",
    "date": "2027-02-01",
    "start": "09:00",
    "end": "09:30",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP101",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A03",
    "activity_name": "Constants i extracció",
    "date": "2027-02-01",
    "start": "09:40",
    "end": "10:10",
    "resource_ids": [
     "INF01",
     "BOX01"
    ],
    "location": {
     "building": "A",
     "room": "Box infermeria 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP102",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-02-01",
    "start": "10:20",
    "end": "11:05",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP002",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A05",
    "activity_name": "RM cerebral",
    "date": "2027-02-02",
    "start": "09:00",
    "end": "09:50",
    "resource_ids": [
     "RM01",
     "RM_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala RM"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP103",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A06",
    "activity_name": "PET amiloide",
    "date": "2027-02-03",
    "start": "08:00",
    "end": "10:00",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala PET"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP104",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A04",
    "activity_name": "Avaluació neuropsicològica",
    "date": "2027-02-04",
    "start": "09:00",
    "end": "10:15",
    "resource_ids": [
     "NPS02",
     "NPSALA01"
    ],
    "location": {
     "building": "A",
     "room": "Sala neuropsicologia 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP105",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A07",
    "activity_name": "PET tau",
    "date": "2027-02-05",
    "start": "08:00",
    "end": "10:00",
    "resource_ids": [
     "PET01",
     "PET_SALA"
    ],
    "location": {
     "building": "B",
     "room": "Sala PET"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP106",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A08",
    "activity_name": "Validació elegibilitat / autorització simulada",
    "date": "2027-02-05",
    "start": "10:30",
    "end": "10:50",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP107",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A10",
    "activity_name": "Tancament de visita i revisió",
    "date": "2027-02-05",
    "start": "11:00",
    "end": "11:20",
    "resource_ids": [
     "NEU02",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP108",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A03",
    "activity_name": "Constants i extracció",
    "date": "2027-02-15",
    "start": "08:00",
    "end": "08:30",
    "resource_ids": [
     "INF01",
     "BOX01"
    ],
    "location": {
     "building": "A",
     "room": "Box infermeria 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP109",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-02-15",
    "start": "08:40",
    "end": "09:25",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP110",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A08",
    "activity_name": "Validació elegibilitat / autorització simulada",
    "date": "2027-02-15",
    "start": "09:35",
    "end": "09:55",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP111",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A09",
    "activity_name": "Administració i observació simulades",
    "date": "2027-02-15",
    "start": "10:05",
    "end": "12:05",
    "resource_ids": [
     "INF02",
     "CAD01"
    ],
    "location": {
     "building": "A",
     "room": "Cadira infusió 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP112",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A04",
    "activity_name": "Avaluació neuropsicològica",
    "date": "2027-02-16",
    "start": "09:00",
    "end": "10:15",
    "resource_ids": [
     "NPS02",
     "NPSALA01"
    ],
    "location": {
     "building": "A",
     "room": "Sala neuropsicologia 1"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP113",
    "participant_id": "P001",
    "visit_id": "B",
    "activity_id": "A10",
    "activity_name": "Tancament de visita i revisió",
    "date": "2027-02-16",
    "start": "10:30",
    "end": "10:50",
    "resource_ids": [
     "NEU01",
     "CON02"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 2"
    },
    "status": "confirmed",
    "provisional": false
   },
   {
    "id": "AP150",
    "participant_id": "P001",
    "visit_id": "W4",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-03-15",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP151",
    "participant_id": "P001",
    "visit_id": "W8",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-04-12",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP152",
    "participant_id": "P001",
    "visit_id": "W12",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-05-10",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP153",
    "participant_id": "P001",
    "visit_id": "W16",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-06-07",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP154",
    "participant_id": "P001",
    "visit_id": "W20",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-07-05",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   },
   {
    "id": "AP155",
    "participant_id": "P001",
    "visit_id": "W24",
    "activity_id": "A02",
    "activity_name": "Visita neurològica i revisió clínica",
    "date": "2027-08-02",
    "start": "09:00",
    "end": "09:45",
    "resource_ids": [
     "NEU01",
     "CON01"
    ],
    "location": {
     "building": "A",
     "room": "Consulta 1"
    },
    "status": "proposed",
    "provisional": true
   }
  ],
  "pending_results": [
   {
    "activity_id": "A05",
    "available_at": "2027-02-03T08:00"
   },
   {
    "activity_id": "A06",
    "available_at": "2027-02-04T08:00"
   }
  ],
  "requests": [
   {
    "id": "SOL-1",
    "participant_id": "P001",
    "type": "change",
    "appointment_id": "AP001",
    "message": "No puc venir dilluns al matí, podria ser un altre dia?",
    "created_at": "2027-01-31T18:20",
    "status": "pending",
    "proposal_id": "PR-014"
   }
  ]
 },
 "participants": {
  "_mock": true,
  "study_id": "NEURO-RUTA-02",
  "items": [
   {
    "id": "P001",
    "status": "screening",
    "d0_preferred": "2027-02-15",
    "d0_range": [
     "2027-02-13",
     "2027-02-18"
    ],
    "d0": "2027-02-15",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP001",
     "participant_id": "P001",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-01",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 1,
    "days_in_hospital": 7
   },
   {
    "id": "P002",
    "status": "screening",
    "d0_preferred": "2027-02-17",
    "d0_range": [
     "2027-02-15",
     "2027-02-20"
    ],
    "d0": "2027-02-17",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP201",
     "participant_id": "P002",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-03",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 6
   },
   {
    "id": "P003",
    "status": "screening",
    "d0_preferred": "2027-02-22",
    "d0_range": [
     "2027-02-20",
     "2027-02-25"
    ],
    "d0": "2027-02-22",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP301",
     "participant_id": "P003",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-08",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 7
   },
   {
    "id": "P004",
    "status": "screening",
    "d0_preferred": "2027-02-24",
    "d0_range": [
     "2027-02-22",
     "2027-02-27"
    ],
    "d0": "2027-02-24",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP401",
     "participant_id": "P004",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-10",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 6
   },
   {
    "id": "P005",
    "status": "screening",
    "d0_preferred": "2027-03-01",
    "d0_range": [
     "2027-02-27",
     "2027-03-04"
    ],
    "d0": "2027-03-01",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP501",
     "participant_id": "P005",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-15",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 7
   },
   {
    "id": "P006",
    "status": "screening",
    "d0_preferred": "2027-03-03",
    "d0_range": [
     "2027-03-01",
     "2027-03-06"
    ],
    "d0": "2027-03-03",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP601",
     "participant_id": "P006",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-17",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 6
   },
   {
    "id": "P007",
    "status": "screening",
    "d0_preferred": "2027-03-08",
    "d0_range": [
     "2027-03-06",
     "2027-03-11"
    ],
    "d0": "2027-03-08",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP701",
     "participant_id": "P007",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-22",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 7
   },
   {
    "id": "P008",
    "status": "screening",
    "d0_preferred": "2027-03-10",
    "d0_range": [
     "2027-03-08",
     "2027-03-13"
    ],
    "d0": "2027-03-10",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP801",
     "participant_id": "P008",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-24",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 6
   },
   {
    "id": "P009",
    "status": "screening",
    "d0_preferred": "2027-03-15",
    "d0_range": [
     "2027-03-13",
     "2027-03-18"
    ],
    "d0": "2027-03-15",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP901",
     "participant_id": "P009",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-03-01",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 7
   },
   {
    "id": "P010",
    "status": "screening",
    "d0_preferred": "2027-03-17",
    "d0_range": [
     "2027-03-15",
     "2027-03-20"
    ],
    "d0": "2027-03-17",
    "current_visit": "S",
    "next_appointment": {
     "id": "AP1001",
     "participant_id": "P010",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-03-03",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "confirmed",
     "provisional": false
    },
    "alerts": 0,
    "days_in_hospital": 6
   }
  ]
 },
 "proposal_PR-012": {
  "_mock": true,
  "id": "PR-012",
  "created_at": "2027-02-01T12:05",
  "reason": {
   "type": "incident",
   "id": "E01",
   "text": "Avaria RM01 el 2027-02-02 de 09:00 a 13:00"
  },
  "status": "pending",
  "feasible": true,
  "alternatives": [
   {
    "profile": "min_days",
    "label": "Menys dies a l'hospital",
    "recommended": true,
    "metrics": {
     "changed": 1,
     "participants_affected": 1,
     "resources_affected": 2,
     "max_days": 7,
     "avg_days": 6.4,
     "total_days": 64,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": "AP002",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "move",
      "before": {
       "date": "2027-02-02",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      },
      "after": {
       "date": "2027-02-03",
       "start": "10:20",
       "end": "11:10",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     }
    ]
   },
   {
    "profile": "earliest",
    "label": "El més aviat possible",
    "recommended": false,
    "metrics": {
     "changed": 1,
     "participants_affected": 1,
     "resources_affected": 2,
     "max_days": 7,
     "avg_days": 6.5,
     "total_days": 65,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": "AP002",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "move",
      "before": {
       "date": "2027-02-02",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "13:00",
       "end": "13:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     }
    ]
   },
   {
    "profile": "min_changes",
    "label": "Menys canvis",
    "recommended": false,
    "metrics": {
     "changed": 1,
     "participants_affected": 1,
     "resources_affected": 2,
     "max_days": 7,
     "avg_days": 6.5,
     "total_days": 65,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": "AP002",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "move",
      "before": {
       "date": "2027-02-02",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      },
      "after": {
       "date": "2027-02-04",
       "start": "10:30",
       "end": "11:20",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     }
    ]
   }
  ],
  "infeasibility": null,
  "resolved": null
 },
 "proposal_PR-013": {
  "_mock": true,
  "id": "PR-013",
  "created_at": "2027-02-01T08:05",
  "reason": {
   "type": "incident",
   "id": "E06",
   "text": "Totes les franges PET bloquejades de l'1 de febrer al 31 de març"
  },
  "status": "pending",
  "feasible": false,
  "alternatives": [],
  "infeasibility": {
   "cause": "No hi ha cap franja de PET dins de les finestres de selecció. El PET amiloide (A06) és obligatori a S.",
   "blocking": {
    "resources": [
     "PET01",
     "PET_SALA"
    ],
    "rules": [
     "R02-window-S"
    ]
   },
   "affected": [
    "P001",
    "P002",
    "P003",
    "P004",
    "P005",
    "P006",
    "P007",
    "P008",
    "P009",
    "P010"
   ],
   "suggestions": [
    "Habilitar franges extraordinàries de PET",
    "Valorar un altre equip PET autoritzat"
   ]
  },
  "resolved": null
 },
 "proposal_PR-014": {
  "_mock": true,
  "id": "PR-014",
  "created_at": "2027-01-31T18:21",
  "reason": {
   "type": "request",
   "id": "SOL-1",
   "text": "P001 demana canviar la cita de dilluns 1/2 (consentiment)"
  },
  "status": "pending",
  "feasible": true,
  "alternatives": [
   {
    "profile": "min_changes",
    "label": "Menys canvis",
    "recommended": true,
    "metrics": {
     "changed": 4,
     "participants_affected": 1,
     "resources_affected": 6,
     "max_days": 7,
     "avg_days": 6.5,
     "total_days": 65,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": "AP001",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": "AP101",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "08:40",
       "end": "09:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": "AP102",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "09:20",
       "end": "10:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": "AP002",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "move",
      "before": {
       "date": "2027-02-02",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "10:30",
       "end": "11:20",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     }
    ]
   },
   {
    "profile": "earliest",
    "label": "El més aviat possible",
    "recommended": false,
    "metrics": {
     "changed": 3,
     "participants_affected": 1,
     "resources_affected": 4,
     "max_days": 7,
     "avg_days": 6.5,
     "total_days": 65,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": "AP001",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-01",
       "start": "12:00",
       "end": "12:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": "AP101",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      },
      "after": {
       "date": "2027-02-01",
       "start": "12:40",
       "end": "13:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": "AP102",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-01",
       "start": "13:20",
       "end": "14:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     }
    ]
   }
  ],
  "infeasibility": null,
  "resolved": null
 },
 "proposal_approved": {
  "_mock": true,
  "proposal": {
   "id": "PR-012",
   "created_at": "2027-02-01T12:05",
   "reason": {
    "type": "incident",
    "id": "E01",
    "text": "Avaria RM01 el 2027-02-02 de 09:00 a 13:00"
   },
   "status": "approved",
   "feasible": true,
   "alternatives": [
    {
     "profile": "min_days",
     "label": "Menys dies a l'hospital",
     "recommended": true,
     "metrics": {
      "changed": 1,
      "participants_affected": 1,
      "resources_affected": 2,
      "max_days": 7,
      "avg_days": 6.4,
      "total_days": 64,
      "avg_wait_min": 102,
      "in_window_pct": 100,
      "max_d0_deviation_days": 0,
      "per_participant": [
       {
        "participant_id": "P001",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-15"
       },
       {
        "participant_id": "P002",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-17"
       },
       {
        "participant_id": "P003",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-22"
       },
       {
        "participant_id": "P004",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-24"
       },
       {
        "participant_id": "P005",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-03-01"
       },
       {
        "participant_id": "P006",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-03"
       },
       {
        "participant_id": "P007",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-08"
       },
       {
        "participant_id": "P008",
        "days": 6,
        "wait_min": 135,
        "d0": "2027-03-10"
       },
       {
        "participant_id": "P009",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-15"
       },
       {
        "participant_id": "P010",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-17"
       }
      ]
     },
     "diff": [
      {
       "appointment_id": "AP002",
       "participant_id": "P001",
       "visit_id": "S",
       "activity_id": "A05",
       "action": "move",
       "before": {
        "date": "2027-02-02",
        "start": "09:00",
        "end": "09:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       },
       "after": {
        "date": "2027-02-03",
        "start": "10:20",
        "end": "11:10",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       }
      }
     ]
    },
    {
     "profile": "earliest",
     "label": "El més aviat possible",
     "recommended": false,
     "metrics": {
      "changed": 1,
      "participants_affected": 1,
      "resources_affected": 2,
      "max_days": 7,
      "avg_days": 6.5,
      "total_days": 65,
      "avg_wait_min": 102,
      "in_window_pct": 100,
      "max_d0_deviation_days": 0,
      "per_participant": [
       {
        "participant_id": "P001",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-15"
       },
       {
        "participant_id": "P002",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-17"
       },
       {
        "participant_id": "P003",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-22"
       },
       {
        "participant_id": "P004",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-24"
       },
       {
        "participant_id": "P005",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-03-01"
       },
       {
        "participant_id": "P006",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-03"
       },
       {
        "participant_id": "P007",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-08"
       },
       {
        "participant_id": "P008",
        "days": 6,
        "wait_min": 135,
        "d0": "2027-03-10"
       },
       {
        "participant_id": "P009",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-15"
       },
       {
        "participant_id": "P010",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-17"
       }
      ]
     },
     "diff": [
      {
       "appointment_id": "AP002",
       "participant_id": "P001",
       "visit_id": "S",
       "activity_id": "A05",
       "action": "move",
       "before": {
        "date": "2027-02-02",
        "start": "09:00",
        "end": "09:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       },
       "after": {
        "date": "2027-02-02",
        "start": "13:00",
        "end": "13:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       }
      }
     ]
    },
    {
     "profile": "min_changes",
     "label": "Menys canvis",
     "recommended": false,
     "metrics": {
      "changed": 1,
      "participants_affected": 1,
      "resources_affected": 2,
      "max_days": 7,
      "avg_days": 6.5,
      "total_days": 65,
      "avg_wait_min": 102,
      "in_window_pct": 100,
      "max_d0_deviation_days": 0,
      "per_participant": [
       {
        "participant_id": "P001",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-15"
       },
       {
        "participant_id": "P002",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-17"
       },
       {
        "participant_id": "P003",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-02-22"
       },
       {
        "participant_id": "P004",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-02-24"
       },
       {
        "participant_id": "P005",
        "days": 7,
        "wait_min": 105,
        "d0": "2027-03-01"
       },
       {
        "participant_id": "P006",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-03"
       },
       {
        "participant_id": "P007",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-08"
       },
       {
        "participant_id": "P008",
        "days": 6,
        "wait_min": 135,
        "d0": "2027-03-10"
       },
       {
        "participant_id": "P009",
        "days": 7,
        "wait_min": 75,
        "d0": "2027-03-15"
       },
       {
        "participant_id": "P010",
        "days": 6,
        "wait_min": 105,
        "d0": "2027-03-17"
       }
      ]
     },
     "diff": [
      {
       "appointment_id": "AP002",
       "participant_id": "P001",
       "visit_id": "S",
       "activity_id": "A05",
       "action": "move",
       "before": {
        "date": "2027-02-02",
        "start": "09:00",
        "end": "09:50",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       },
       "after": {
        "date": "2027-02-04",
        "start": "10:30",
        "end": "11:20",
        "resource_ids": [
         "RM01",
         "RM_SALA"
        ]
       }
      }
     ]
    }
   ],
   "infeasibility": null,
   "resolved": {
    "at": "2027-02-01T12:10",
    "by": "coord",
    "profile": "min_days",
    "reason": null
   }
  },
  "notifications": [
   {
    "id": "NOT-2",
    "to": "P001",
    "channel": "sms",
    "at": "2027-02-01T12:10",
    "text": "AssaigHub: la teva RM s'ha mogut al dimecres 3/2 a les 10:20 (edifici B)."
   }
  ],
  "changelog": [
   {
    "id": "LOG-3",
    "at": "2027-02-01T12:10",
    "actor": "coord",
    "role": "coord",
    "entity": {
     "type": "appointment",
     "id": "AP002"
    },
    "before": {
     "date": "2027-02-02",
     "start": "09:00"
    },
    "after": {
     "date": "2027-02-03",
     "start": "10:20"
    },
    "reason": "E01 · Avaria RM01",
    "validation": "approved",
    "proposal_id": "PR-012"
   }
  ]
 },
 "proposal_plan": {
  "_mock": true,
  "id": "PR-011",
  "created_at": "2027-01-31T09:00",
  "reason": {
   "type": "initial_plan",
   "id": null,
   "text": "Planificació conjunta de selecció i basal (10 participants)"
  },
  "status": "pending",
  "feasible": true,
  "alternatives": [
   {
    "profile": "min_days",
    "label": "Menys dies a l'hospital",
    "recommended": true,
    "metrics": {
     "changed": 0,
     "participants_affected": 10,
     "resources_affected": 18,
     "max_days": 7,
     "avg_days": 6.5,
     "total_days": 65,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-04",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-16",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-16",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-10",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-02",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-04",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-07",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-07",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-09",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-04",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-08",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-08",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-08",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-09",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-11",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-23",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-23",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-22",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-19",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-17",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-09",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-11",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-14",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-14",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-24",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-21",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-19",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-16",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-11",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-16",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-02",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-02",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-29",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-26",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-24",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-21",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-19",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-16",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-21",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-21",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-31",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-28",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-26",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-23",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-21",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-18",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-23",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-09",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-09",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-03",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-31",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-28",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-26",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-23",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-28",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-28",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-28",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-11",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-11",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-02",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-30",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-28",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-25",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-02",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-16",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-16",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-10",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-02",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-30",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-07",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-07",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-18",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-18",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-09",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-04",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-09-01",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     }
    ]
   },
   {
    "profile": "earliest",
    "label": "El més aviat possible",
    "recommended": false,
    "metrics": {
     "changed": 0,
     "participants_affected": 10,
     "resources_affected": 18,
     "max_days": 8,
     "avg_days": 7.4,
     "total_days": 74,
     "avg_wait_min": 25,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-04",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-16",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-16",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-10",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P001",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-02",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-03",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-04",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-05",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-07",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-07",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-09",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P002",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-04",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-08",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-08",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-08",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-09",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-11",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-23",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-23",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-22",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-19",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-17",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P003",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-09",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-10",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-11",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-12",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-14",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-14",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-24",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-21",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-19",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-16",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P004",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-11",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-15",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-16",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-02",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-02",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-29",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-26",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-24",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-21",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-19",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P005",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-16",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-17",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-18",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-19",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-21",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-21",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-31",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-28",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-26",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-23",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-21",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P006",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-18",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-22",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-23",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-08",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-09",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-09",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-03",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-31",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-28",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-26",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P007",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-23",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-24",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-25",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-26",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A07",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-28",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-28",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-02-28",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-10",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-11",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-11",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-02",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-30",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-28",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P008",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-25",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-02",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-15",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-16",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-16",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-10",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-05",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-02",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P009",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-30",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-03",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-04",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A06",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "08:00",
       "end": "10:00",
       "resource_ids": [
        "PET01",
        "PET_SALA"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-05",
       "start": "10:30",
       "end": "11:45",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-07",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "S",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-07",
       "start": "11:00",
       "end": "11:20",
       "resource_ids": [
        "NEU02",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A03",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "08:40",
       "end": "09:25",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A08",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "09:35",
       "end": "09:55",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A09",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-17",
       "start": "10:05",
       "end": "12:05",
       "resource_ids": [
        "INF02",
        "CAD01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A04",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-18",
       "start": "09:00",
       "end": "10:15",
       "resource_ids": [
        "NPS02",
        "NPSALA01"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "B",
      "activity_id": "A10",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-03-18",
       "start": "10:30",
       "end": "10:50",
       "resource_ids": [
        "NEU01",
        "CON02"
       ]
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W4",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-04-14",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W8",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-05-12",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W12",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-06-09",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W16",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-07-07",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W20",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-08-04",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     },
     {
      "appointment_id": null,
      "participant_id": "P010",
      "visit_id": "W24",
      "activity_id": "A02",
      "action": "create",
      "before": null,
      "after": {
       "date": "2027-09-01",
       "start": "09:00",
       "end": "09:45",
       "resource_ids": [
        "NEU01",
        "CON01"
       ],
       "provisional": true
      }
     }
    ]
   }
  ],
  "infeasibility": null,
  "resolved": null
 },
 "proposal_rejected": {
  "_mock": true,
  "id": "PR-014",
  "created_at": "2027-01-31T18:21",
  "reason": {
   "type": "request",
   "id": "SOL-1",
   "text": "P001 demana canviar la cita de dilluns 1/2 (consentiment)"
  },
  "status": "rejected",
  "feasible": true,
  "alternatives": [
   {
    "profile": "min_changes",
    "label": "Menys canvis",
    "recommended": true,
    "metrics": {
     "changed": 4,
     "participants_affected": 1,
     "resources_affected": 6,
     "max_days": 7,
     "avg_days": 6.5,
     "total_days": 65,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": "AP001",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "08:00",
       "end": "08:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": "AP101",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "08:40",
       "end": "09:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": "AP102",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "09:20",
       "end": "10:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": "AP002",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A05",
      "action": "move",
      "before": {
       "date": "2027-02-02",
       "start": "09:00",
       "end": "09:50",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      },
      "after": {
       "date": "2027-02-02",
       "start": "10:30",
       "end": "11:20",
       "resource_ids": [
        "RM01",
        "RM_SALA"
       ]
      }
     }
    ]
   },
   {
    "profile": "earliest",
    "label": "El més aviat possible",
    "recommended": false,
    "metrics": {
     "changed": 3,
     "participants_affected": 1,
     "resources_affected": 4,
     "max_days": 7,
     "avg_days": 6.5,
     "total_days": 65,
     "avg_wait_min": 102,
     "in_window_pct": 100,
     "max_d0_deviation_days": 0,
     "per_participant": [
      {
       "participant_id": "P001",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-15"
      },
      {
       "participant_id": "P002",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-17"
      },
      {
       "participant_id": "P003",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-02-22"
      },
      {
       "participant_id": "P004",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-02-24"
      },
      {
       "participant_id": "P005",
       "days": 7,
       "wait_min": 105,
       "d0": "2027-03-01"
      },
      {
       "participant_id": "P006",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-03"
      },
      {
       "participant_id": "P007",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-08"
      },
      {
       "participant_id": "P008",
       "days": 6,
       "wait_min": 135,
       "d0": "2027-03-10"
      },
      {
       "participant_id": "P009",
       "days": 7,
       "wait_min": 75,
       "d0": "2027-03-15"
      },
      {
       "participant_id": "P010",
       "days": 6,
       "wait_min": 105,
       "d0": "2027-03-17"
      }
     ]
    },
    "diff": [
     {
      "appointment_id": "AP001",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A01",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:00",
       "end": "09:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-01",
       "start": "12:00",
       "end": "12:30",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     },
     {
      "appointment_id": "AP101",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A03",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "09:40",
       "end": "10:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      },
      "after": {
       "date": "2027-02-01",
       "start": "12:40",
       "end": "13:10",
       "resource_ids": [
        "INF01",
        "BOX01"
       ]
      }
     },
     {
      "appointment_id": "AP102",
      "participant_id": "P001",
      "visit_id": "S",
      "activity_id": "A02",
      "action": "move",
      "before": {
       "date": "2027-02-01",
       "start": "10:20",
       "end": "11:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      },
      "after": {
       "date": "2027-02-01",
       "start": "13:20",
       "end": "14:05",
       "resource_ids": [
        "NEU01",
        "CON01"
       ]
      }
     }
    ]
   }
  ],
  "infeasibility": null,
  "resolved": {
   "at": "2027-02-01T09:00",
   "by": "coord",
   "profile": null,
   "reason": "Ja s'ha parlat per telèfon amb el participant"
  }
 },
 "proposals_pending": {
  "_mock": true,
  "items": [
   {
    "id": "PR-012",
    "created_at": "2027-02-01T12:05",
    "reason": {
     "type": "incident",
     "id": "E01",
     "text": "Avaria RM01 el 2027-02-02 de 09:00 a 13:00"
    },
    "status": "pending",
    "feasible": true,
    "alternatives": [
     {
      "profile": "min_days",
      "label": "Menys dies a l'hospital",
      "recommended": true,
      "metrics": {
       "changed": 1,
       "participants_affected": 1,
       "resources_affected": 2,
       "max_days": 7,
       "avg_days": 6.4,
       "total_days": 64,
       "avg_wait_min": 102,
       "in_window_pct": 100,
       "max_d0_deviation_days": 0
      }
     },
     {
      "profile": "earliest",
      "label": "El més aviat possible",
      "recommended": false,
      "metrics": {
       "changed": 1,
       "participants_affected": 1,
       "resources_affected": 2,
       "max_days": 7,
       "avg_days": 6.5,
       "total_days": 65,
       "avg_wait_min": 102,
       "in_window_pct": 100,
       "max_d0_deviation_days": 0
      }
     },
     {
      "profile": "min_changes",
      "label": "Menys canvis",
      "recommended": false,
      "metrics": {
       "changed": 1,
       "participants_affected": 1,
       "resources_affected": 2,
       "max_days": 7,
       "avg_days": 6.5,
       "total_days": 65,
       "avg_wait_min": 102,
       "in_window_pct": 100,
       "max_d0_deviation_days": 0
      }
     }
    ],
    "infeasibility": null,
    "resolved": null
   },
   {
    "id": "PR-013",
    "created_at": "2027-02-01T08:05",
    "reason": {
     "type": "incident",
     "id": "E06",
     "text": "Totes les franges PET bloquejades de l'1 de febrer al 31 de març"
    },
    "status": "pending",
    "feasible": false,
    "alternatives": [],
    "infeasibility": {
     "cause": "No hi ha cap franja de PET dins de les finestres de selecció. El PET amiloide (A06) és obligatori a S.",
     "blocking": {
      "resources": [
       "PET01",
       "PET_SALA"
      ],
      "rules": [
       "R02-window-S"
      ]
     },
     "affected": [
      "P001",
      "P002",
      "P003",
      "P004",
      "P005",
      "P006",
      "P007",
      "P008",
      "P009",
      "P010"
     ],
     "suggestions": [
      "Habilitar franges extraordinàries de PET",
      "Valorar un altre equip PET autoritzat"
     ]
    },
    "resolved": null
   },
   {
    "id": "PR-014",
    "created_at": "2027-01-31T18:21",
    "reason": {
     "type": "request",
     "id": "SOL-1",
     "text": "P001 demana canviar la cita de dilluns 1/2 (consentiment)"
    },
    "status": "pending",
    "feasible": true,
    "alternatives": [
     {
      "profile": "min_changes",
      "label": "Menys canvis",
      "recommended": true,
      "metrics": {
       "changed": 4,
       "participants_affected": 1,
       "resources_affected": 6,
       "max_days": 7,
       "avg_days": 6.5,
       "total_days": 65,
       "avg_wait_min": 102,
       "in_window_pct": 100,
       "max_d0_deviation_days": 0
      }
     },
     {
      "profile": "earliest",
      "label": "El més aviat possible",
      "recommended": false,
      "metrics": {
       "changed": 3,
       "participants_affected": 1,
       "resources_affected": 4,
       "max_days": 7,
       "avg_days": 6.5,
       "total_days": 65,
       "avg_wait_min": 102,
       "in_window_pct": 100,
       "max_d0_deviation_days": 0
      }
     }
    ],
    "infeasibility": null,
    "resolved": null
   }
  ]
 },
 "protocol": {
  "_mock": true,
  "study_id": "NEURO-RUTA-02",
  "name": "NEURO-RUTA 02",
  "sponsor": "Promotor fictici",
  "version": "2.1",
  "status": "published",
  "anchor": {
   "name": "D0",
   "defined_by": {
    "visit": "B",
    "activity": "A09"
   }
  },
  "participant_attributes": [
   {
    "key": "accepta_tau",
    "type": "boolean",
    "label": "Accepta PET tau"
   },
   {
    "key": "elegible_tau",
    "type": "boolean",
    "label": "Elegible per a PET tau"
   }
  ],
  "visits": [
   {
    "id": "S",
    "name": "Selecció",
    "order": 1,
    "window": [
     -28,
     -1
    ],
    "anchor": "D0"
   },
   {
    "id": "B",
    "name": "Basal",
    "order": 2,
    "window": [
     -2,
     2
    ],
    "anchor": "D0"
   },
   {
    "id": "W4",
    "name": "Setmana 4",
    "order": 3,
    "window": [
     24,
     32
    ],
    "anchor": "D0"
   },
   {
    "id": "W8",
    "name": "Setmana 8",
    "order": 4,
    "window": [
     52,
     60
    ],
    "anchor": "D0"
   },
   {
    "id": "W12",
    "name": "Setmana 12",
    "order": 5,
    "window": [
     77,
     91
    ],
    "anchor": "D0"
   },
   {
    "id": "W16",
    "name": "Setmana 16",
    "order": 6,
    "window": [
     105,
     119
    ],
    "anchor": "D0"
   },
   {
    "id": "W20",
    "name": "Setmana 20",
    "order": 7,
    "window": [
     133,
     147
    ],
    "anchor": "D0"
   },
   {
    "id": "W24",
    "name": "Setmana 24",
    "order": 8,
    "window": [
     158,
     178
    ],
    "anchor": "D0"
   }
  ],
  "activities": [
   {
    "id": "A01",
    "name": "Consentiment informat",
    "duration_min": 30,
    "resource_groups": [
     "NEU",
     "CONS"
    ],
    "service": "Neurologia",
    "rest_after_min": 0,
    "result_delay": null,
    "note": "Presencial; abans de qualsevol activitat"
   },
   {
    "id": "A02",
    "name": "Visita neurològica i revisió clínica",
    "duration_min": 45,
    "resource_groups": [
     "NEU",
     "CONS"
    ],
    "service": "Neurologia",
    "rest_after_min": 0,
    "result_delay": null,
    "note": "AE i medicació concomitant a partir de B"
   },
   {
    "id": "A03",
    "name": "Constants i extracció",
    "duration_min": 30,
    "resource_groups": [
     "ENF",
     "BOX"
    ],
    "service": "Infermeria",
    "rest_after_min": 0,
    "result_delay": {
     "days": 2,
     "at": "08:00"
    },
    "note": "Resultat analític simulat a les 08:00 del segon dia natural posterior"
   },
   {
    "id": "A04",
    "name": "Avaluació neuropsicològica",
    "duration_min": 75,
    "resource_groups": [
     "NPS",
     "SALA_NPS"
    ],
    "service": "Neuropsicologia",
    "rest_after_min": 15,
    "result_delay": null,
    "note": "Descans posterior de 15 min"
   },
   {
    "id": "A05",
    "name": "RM cerebral",
    "duration_min": 50,
    "resource_groups": [
     "RM",
     "SALA_RM"
    ],
    "service": "Imatge",
    "rest_after_min": 0,
    "result_delay": {
     "days": 1,
     "at": "08:00"
    },
    "note": "Informe simulat a les 08:00 del dia natural posterior"
   },
   {
    "id": "A06",
    "name": "PET amiloide",
    "duration_min": 120,
    "resource_groups": [
     "PET",
     "SALA_PET"
    ],
    "service": "Imatge",
    "rest_after_min": 0,
    "result_delay": {
     "days": 1,
     "at": "08:00"
    },
    "note": "Informe simulat a les 08:00 del dia natural posterior"
   },
   {
    "id": "A07",
    "name": "PET tau",
    "duration_min": 120,
    "resource_groups": [
     "PET",
     "SALA_PET"
    ],
    "service": "Imatge",
    "rest_after_min": 0,
    "result_delay": null,
    "note": "Opcional; només si acceptat i elegible"
   },
   {
    "id": "A08",
    "name": "Validació elegibilitat / autorització simulada",
    "duration_min": 20,
    "resource_groups": [
     "NEU",
     "CONS"
    ],
    "service": "Neurologia",
    "rest_after_min": 0,
    "result_delay": null,
    "note": "Revisió de resultats; presencial en aquest exercici"
   },
   {
    "id": "A09",
    "name": "Administració i observació simulades",
    "duration_min": 120,
    "resource_groups": [
     "ENF",
     "CADIRA"
    ],
    "service": "Infermeria",
    "rest_after_min": 0,
    "result_delay": null,
    "note": "Reserva contínua de 120 min; sense dosi ni pauta clínica real"
   },
   {
    "id": "A10",
    "name": "Tancament de visita i revisió",
    "duration_min": 20,
    "resource_groups": [
     "NEU",
     "CONS"
    ],
    "service": "Neurologia",
    "rest_after_min": 0,
    "result_delay": null,
    "note": "Última activitat obligatòria de la visita"
   }
  ],
  "soa": [
   {
    "visit": "S",
    "activity": "A01",
    "mode": "X"
   },
   {
    "visit": "S",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "B",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "W4",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "W8",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "W12",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "W16",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "W20",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "W24",
    "activity": "A02",
    "mode": "X"
   },
   {
    "visit": "S",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "B",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "W4",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "W8",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "W12",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "W16",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "W20",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "W24",
    "activity": "A03",
    "mode": "X"
   },
   {
    "visit": "S",
    "activity": "A04",
    "mode": "X"
   },
   {
    "visit": "B",
    "activity": "A04",
    "mode": "X"
   },
   {
    "visit": "W12",
    "activity": "A04",
    "mode": "X"
   },
   {
    "visit": "W24",
    "activity": "A04",
    "mode": "X"
   },
   {
    "visit": "S",
    "activity": "A05",
    "mode": "X"
   },
   {
    "visit": "W8",
    "activity": "A05",
    "mode": "X"
   },
   {
    "visit": "W16",
    "activity": "A05",
    "mode": "X"
   },
   {
    "visit": "W24",
    "activity": "A05",
    "mode": "X"
   },
   {
    "visit": "S",
    "activity": "A06",
    "mode": "X"
   },
   {
    "visit": "S",
    "activity": "A07",
    "mode": "O",
    "condition": "accepta_tau && elegible_tau"
   },
   {
    "visit": "W24",
    "activity": "A07",
    "mode": "O",
    "condition": "accepta_tau && elegible_tau"
   },
   {
    "visit": "S",
    "activity": "A08",
    "mode": "X"
   },
   {
    "visit": "B",
    "activity": "A08",
    "mode": "X"
   },
   {
    "visit": "W4",
    "activity": "A08",
    "mode": "X"
   },
   {
    "visit": "W8",
    "activity": "A08",
    "mode": "X"
   },
   {
    "visit": "W12",
    "activity": "A08",
    "mode": "X"
   },
   {
    "visit": "W16",
    "activity": "A08",
    "mode": "X"
   },
   {
    "visit": "W20",
    "activity": "A08",
    "mode": "X"
   },
   {
    "visit": "B",
    "activity": "A09",
    "mode": "X"
   },
   {
    "visit": "W4",
    "activity": "A09",
    "mode": "X"
   },
   {
    "visit": "W8",
    "activity": "A09",
    "mode": "X"
   },
   {
    "visit": "W12",
    "activity": "A09",
    "mode": "X"
   },
   {
    "visit": "W16",
    "activity": "A09",
    "mode": "X"
   },
   {
    "visit": "W20",
    "activity": "A09",
    "mode": "X"
   },
   {
    "visit": "S",
    "activity": "A10",
    "mode": "X"
   },
   {
    "visit": "B",
    "activity": "A10",
    "mode": "X"
   },
   {
    "visit": "W4",
    "activity": "A10",
    "mode": "X"
   },
   {
    "visit": "W8",
    "activity": "A10",
    "mode": "X"
   },
   {
    "visit": "W12",
    "activity": "A10",
    "mode": "X"
   },
   {
    "visit": "W16",
    "activity": "A10",
    "mode": "X"
   },
   {
    "visit": "W20",
    "activity": "A10",
    "mode": "X"
   },
   {
    "visit": "W24",
    "activity": "A10",
    "mode": "X"
   }
  ],
  "rules": [
   {
    "id": "R02-anchor",
    "source": "R02",
    "type": "anchor",
    "visit": "B",
    "activity": "A09",
    "text": "A09 de la visita B defineix el dia 0 (D0), dins del rang del participant"
   },
   {
    "id": "R02-window-S",
    "source": "R02",
    "type": "window",
    "visit": "S",
    "min": -28,
    "max": -1,
    "anchor": "D0",
    "text": "S entre D0-28 i D0-1"
   },
   {
    "id": "R02-window-B",
    "source": "R02",
    "type": "window",
    "visit": "B",
    "min": -2,
    "max": 2,
    "anchor": "D0",
    "text": "B entre D0-2 i D0+2"
   },
   {
    "id": "R02-window-W4",
    "source": "R02",
    "type": "window",
    "visit": "W4",
    "min": 24,
    "max": 32,
    "anchor": "D0",
    "text": "W4 entre D0+24 i D0+32"
   },
   {
    "id": "R02-window-W8",
    "source": "R02",
    "type": "window",
    "visit": "W8",
    "min": 52,
    "max": 60,
    "anchor": "D0",
    "text": "W8 entre D0+52 i D0+60"
   },
   {
    "id": "R02-window-W12",
    "source": "R02",
    "type": "window",
    "visit": "W12",
    "min": 77,
    "max": 91,
    "anchor": "D0",
    "text": "W12 entre D0+77 i D0+91"
   },
   {
    "id": "R02-window-W16",
    "source": "R02",
    "type": "window",
    "visit": "W16",
    "min": 105,
    "max": 119,
    "anchor": "D0",
    "text": "W16 entre D0+105 i D0+119"
   },
   {
    "id": "R02-window-W20",
    "source": "R02",
    "type": "window",
    "visit": "W20",
    "min": 133,
    "max": 147,
    "anchor": "D0",
    "text": "W20 entre D0+133 i D0+147"
   },
   {
    "id": "R02-window-W24",
    "source": "R02",
    "type": "window",
    "visit": "W24",
    "min": 158,
    "max": 178,
    "anchor": "D0",
    "text": "W24 entre D0+158 i D0+178"
   },
   {
    "id": "R01",
    "source": "R01",
    "type": "order",
    "before": "A01",
    "after": "*",
    "scope": "same_visit",
    "visits": [
     "S"
    ],
    "text": "A01 (consentiment) abans de qualsevol altra activitat"
   },
   {
    "id": "R03-a03-a02",
    "source": "R03",
    "type": "order",
    "before": "A03",
    "after": "A02",
    "scope": "same_visit",
    "visits": "*",
    "text": "A03 abans d'A02 a cada visita"
   },
   {
    "id": "R03-a02-a08",
    "source": "R03",
    "type": "order",
    "before": "A02",
    "after": "A08",
    "scope": "same_visit",
    "visits": "*",
    "text": "A08 després d'A02"
   },
   {
    "id": "R05-a03-a08",
    "source": "R05",
    "type": "order",
    "before": "A03",
    "after": "A08",
    "scope": "same_visit",
    "visits": [
     "B",
     "W4",
     "W8",
     "W12",
     "W16",
     "W20"
    ],
    "text": "A08 després d'A03"
   },
   {
    "id": "R05-a08-a09",
    "source": "R05",
    "type": "order",
    "before": "A08",
    "after": "A09",
    "scope": "same_visit",
    "visits": [
     "B",
     "W4",
     "W8",
     "W12",
     "W16",
     "W20"
    ],
    "text": "A09 després d'A08"
   },
   {
    "id": "R03-a10-last",
    "source": "R03",
    "type": "order",
    "before": "*",
    "after": "A10",
    "scope": "same_visit",
    "visits": "*",
    "text": "A10 és l'última activitat de la visita"
   },
   {
    "id": "R04-results",
    "source": "R04",
    "type": "needs_result",
    "activity": "A08",
    "requires": [
     "A03",
     "A05",
     "A06"
    ],
    "visits": [
     "S"
    ],
    "text": "A S, A08 només amb els informes d'A03, A05 i A06"
   },
   {
    "id": "R05-rm-results",
    "source": "R05",
    "type": "needs_result",
    "activity": "A08",
    "requires": [
     "A05"
    ],
    "visits": [
     "W8",
     "W16"
    ],
    "text": "A W8 i W16, A08 només amb l'informe de la RM"
   },
   {
    "id": "R06-days",
    "source": "R06",
    "type": "day_relation",
    "a": "A06",
    "b": "A07",
    "relation": "different_day",
    "text": "PET amiloide i PET tau en dies diferents"
   },
   {
    "id": "R06-condition",
    "source": "R06",
    "type": "condition",
    "activity": "A07",
    "expression": "accepta_tau && elegible_tau",
    "text": "A07 només si el participant accepta i és elegible"
   }
  ],
  "preferences": [
   "earliest",
   "min_days",
   "min_changes"
  ]
 },
 "protocol_draft_saved": {
  "_mock": true,
  "version": "draft",
  "saved_at": "2027-01-31T10:15"
 },
 "protocol_published": {
  "_mock": true,
  "version": "2.2",
  "published_at": "2027-01-31T10:30"
 },
 "protocol_validate_errors": {
  "_mock": true,
  "ok": false,
  "checks": [
   {
    "level": "error",
    "code": "order_cycle",
    "text": "Cicle a les regles d'ordre: A02 abans d'A03 i A03 abans d'A02.",
    "refs": [
     "R03a",
     "R03x"
    ]
   },
   {
    "level": "error",
    "code": "optional_without_condition",
    "text": "A07 és opcional (O) a S però no té condició.",
    "refs": [
     "A07"
    ]
   },
   {
    "level": "warning",
    "code": "tight_window",
    "text": "La finestra de B (D0-2..D0+2) és de només 5 dies.",
    "refs": [
     "R02-window-B"
    ]
   }
  ],
  "test_route": null
 },
 "protocol_validate_ok": {
  "_mock": true,
  "ok": true,
  "checks": [
   {
    "level": "warning",
    "code": "tight_window",
    "text": "La finestra de B (D0-2..D0+2) és de només 5 dies.",
    "refs": [
     "R02-window-B"
    ]
   }
  ],
  "test_route": {
   "feasible": true,
   "appointments": [
    {
     "id": "TEST01",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A01",
     "activity_name": "Consentiment informat",
     "date": "2027-02-01",
     "start": "09:00",
     "end": "09:30",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST02",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A03",
     "activity_name": "Constants i extracció",
     "date": "2027-02-01",
     "start": "09:40",
     "end": "10:10",
     "resource_ids": [
      "INF01",
      "BOX01"
     ],
     "location": {
      "building": "A",
      "room": "Box infermeria 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST03",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A02",
     "activity_name": "Visita neurològica i revisió clínica",
     "date": "2027-02-01",
     "start": "10:20",
     "end": "11:05",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST04",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A05",
     "activity_name": "RM cerebral",
     "date": "2027-02-02",
     "start": "09:00",
     "end": "09:50",
     "resource_ids": [
      "RM01",
      "RM_SALA"
     ],
     "location": {
      "building": "B",
      "room": "Sala RM"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST05",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A06",
     "activity_name": "PET amiloide",
     "date": "2027-02-03",
     "start": "08:00",
     "end": "10:00",
     "resource_ids": [
      "PET01",
      "PET_SALA"
     ],
     "location": {
      "building": "B",
      "room": "Sala PET"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST06",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A04",
     "activity_name": "Avaluació neuropsicològica",
     "date": "2027-02-04",
     "start": "09:00",
     "end": "10:15",
     "resource_ids": [
      "NPS02",
      "NPSALA01"
     ],
     "location": {
      "building": "A",
      "room": "Sala neuropsicologia 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST07",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A07",
     "activity_name": "PET tau",
     "date": "2027-02-05",
     "start": "08:00",
     "end": "10:00",
     "resource_ids": [
      "PET01",
      "PET_SALA"
     ],
     "location": {
      "building": "B",
      "room": "Sala PET"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST08",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A08",
     "activity_name": "Validació elegibilitat / autorització simulada",
     "date": "2027-02-05",
     "start": "10:30",
     "end": "10:50",
     "resource_ids": [
      "NEU02",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST09",
     "participant_id": "TEST",
     "visit_id": "S",
     "activity_id": "A10",
     "activity_name": "Tancament de visita i revisió",
     "date": "2027-02-05",
     "start": "11:00",
     "end": "11:20",
     "resource_ids": [
      "NEU02",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST10",
     "participant_id": "TEST",
     "visit_id": "B",
     "activity_id": "A03",
     "activity_name": "Constants i extracció",
     "date": "2027-02-15",
     "start": "08:00",
     "end": "08:30",
     "resource_ids": [
      "INF01",
      "BOX01"
     ],
     "location": {
      "building": "A",
      "room": "Box infermeria 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST11",
     "participant_id": "TEST",
     "visit_id": "B",
     "activity_id": "A02",
     "activity_name": "Visita neurològica i revisió clínica",
     "date": "2027-02-15",
     "start": "08:40",
     "end": "09:25",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST12",
     "participant_id": "TEST",
     "visit_id": "B",
     "activity_id": "A08",
     "activity_name": "Validació elegibilitat / autorització simulada",
     "date": "2027-02-15",
     "start": "09:35",
     "end": "09:55",
     "resource_ids": [
      "NEU01",
      "CON01"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST13",
     "participant_id": "TEST",
     "visit_id": "B",
     "activity_id": "A09",
     "activity_name": "Administració i observació simulades",
     "date": "2027-02-15",
     "start": "10:05",
     "end": "12:05",
     "resource_ids": [
      "INF02",
      "CAD01"
     ],
     "location": {
      "building": "A",
      "room": "Cadira infusió 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST14",
     "participant_id": "TEST",
     "visit_id": "B",
     "activity_id": "A04",
     "activity_name": "Avaluació neuropsicològica",
     "date": "2027-02-16",
     "start": "09:00",
     "end": "10:15",
     "resource_ids": [
      "NPS02",
      "NPSALA01"
     ],
     "location": {
      "building": "A",
      "room": "Sala neuropsicologia 1"
     },
     "status": "proposed",
     "provisional": false
    },
    {
     "id": "TEST15",
     "participant_id": "TEST",
     "visit_id": "B",
     "activity_id": "A10",
     "activity_name": "Tancament de visita i revisió",
     "date": "2027-02-16",
     "start": "10:30",
     "end": "10:50",
     "resource_ids": [
      "NEU01",
      "CON02"
     ],
     "location": {
      "building": "A",
      "room": "Consulta 2"
     },
     "status": "proposed",
     "provisional": false
    }
   ]
  }
 },
 "request_created": {
  "_mock": true,
  "id": "SOL-2",
  "participant_id": "P001",
  "type": "change",
  "appointment_id": "AP104",
  "message": "Puc venir a la tarda?",
  "created_at": "2027-01-31T19:00",
  "status": "pending",
  "proposal_id": "PR-016"
 },
 "requests": {
  "_mock": true,
  "items": [
   {
    "id": "SOL-1",
    "participant_id": "P001",
    "type": "change",
    "appointment_id": "AP001",
    "message": "No puc venir dilluns al matí, podria ser un altre dia?",
    "created_at": "2027-01-31T18:20",
    "status": "pending",
    "proposal_id": "PR-014"
   }
  ]
 },
 "resource_groups": {
  "_mock": true,
  "items": [
   {
    "id": "NEU",
    "name": "Neurologia",
    "section": "neurologia",
    "resources": [
     "NEU01",
     "NEU02"
    ]
   },
   {
    "id": "NPS",
    "name": "Neuropsicologia",
    "section": "neuropsicologia",
    "resources": [
     "NPS01",
     "NPS02"
    ]
   },
   {
    "id": "ENF",
    "name": "Infermeria",
    "section": "infermeria",
    "resources": [
     "INF01",
     "INF02"
    ]
   },
   {
    "id": "PET",
    "name": "Equip PET",
    "section": "imatge",
    "resources": [
     "PET01"
    ]
   },
   {
    "id": "RM",
    "name": "Equip RM",
    "section": "imatge",
    "resources": [
     "RM01"
    ]
   },
   {
    "id": "CONS",
    "name": "Consultes",
    "section": "neurologia",
    "resources": [
     "CON01",
     "CON02"
    ]
   },
   {
    "id": "SALA_NPS",
    "name": "Sales de neuropsicologia",
    "section": "neuropsicologia",
    "resources": [
     "NPSALA01",
     "NPSALA02"
    ]
   },
   {
    "id": "BOX",
    "name": "Boxes d'infermeria",
    "section": "infermeria",
    "resources": [
     "BOX01",
     "BOX02"
    ]
   },
   {
    "id": "CADIRA",
    "name": "Cadires d'infusió",
    "section": "infermeria",
    "resources": [
     "CAD01",
     "CAD02"
    ]
   },
   {
    "id": "SALA_PET",
    "name": "Sala PET",
    "section": "imatge",
    "resources": [
     "PET_SALA"
    ]
   },
   {
    "id": "SALA_RM",
    "name": "Sala RM",
    "section": "imatge",
    "resources": [
     "RM_SALA"
    ]
   }
  ]
 },
 "resources": {
  "_mock": true,
  "items": [
   {
    "id": "NEU01",
    "group_id": "NEU",
    "name": "Neurologia 1",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4
    ],
    "usual_start": "08:00",
    "usual_end": "14:00",
    "section": "neurologia"
   },
   {
    "id": "NEU02",
    "group_id": "NEU",
    "name": "Neurologia 2",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     3,
     4,
     5
    ],
    "usual_start": "09:00",
    "usual_end": "15:00",
    "section": "neurologia"
   },
   {
    "id": "NPS01",
    "group_id": "NPS",
    "name": "Neuropsicologia 1",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     5
    ],
    "usual_start": "09:00",
    "usual_end": "14:00",
    "section": "neuropsicologia"
   },
   {
    "id": "NPS02",
    "group_id": "NPS",
    "name": "Neuropsicologia 2",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "13:00",
    "section": "neuropsicologia"
   },
   {
    "id": "INF01",
    "group_id": "ENF",
    "name": "Infermeria 1",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "14:00",
    "section": "infermeria"
   },
   {
    "id": "INF02",
    "group_id": "ENF",
    "name": "Infermeria 2",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "14:00",
    "section": "infermeria"
   },
   {
    "id": "PET01",
    "group_id": "PET",
    "name": "Equip i personal PET",
    "building": "B",
    "capacity": 1,
    "usual_weekdays": [
     3,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "14:00",
    "section": "imatge"
   },
   {
    "id": "RM01",
    "group_id": "RM",
    "name": "Equip i personal RM",
    "building": "B",
    "capacity": 1,
    "usual_weekdays": [
     2,
     4
    ],
    "usual_start": "08:00",
    "usual_end": "14:00",
    "section": "imatge"
   },
   {
    "id": "CON01",
    "group_id": "CONS",
    "name": "Consulta 1",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "16:00",
    "section": "neurologia"
   },
   {
    "id": "CON02",
    "group_id": "CONS",
    "name": "Consulta 2",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "16:00",
    "section": "neurologia"
   },
   {
    "id": "NPSALA01",
    "group_id": "SALA_NPS",
    "name": "Sala neuropsicologia 1",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "15:00",
    "section": "neuropsicologia"
   },
   {
    "id": "NPSALA02",
    "group_id": "SALA_NPS",
    "name": "Sala neuropsicologia 2",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "15:00",
    "section": "neuropsicologia"
   },
   {
    "id": "BOX01",
    "group_id": "BOX",
    "name": "Box infermeria 1",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "15:00",
    "section": "infermeria"
   },
   {
    "id": "BOX02",
    "group_id": "BOX",
    "name": "Box infermeria 2",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "15:00",
    "section": "infermeria"
   },
   {
    "id": "CAD01",
    "group_id": "CADIRA",
    "name": "Cadira infusió 1",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "15:00",
    "section": "infermeria"
   },
   {
    "id": "CAD02",
    "group_id": "CADIRA",
    "name": "Cadira infusió 2",
    "building": "A",
    "capacity": 1,
    "usual_weekdays": [
     1,
     2,
     3,
     4,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "15:00",
    "section": "infermeria"
   },
   {
    "id": "PET_SALA",
    "group_id": "SALA_PET",
    "name": "Sala PET",
    "building": "B",
    "capacity": 1,
    "usual_weekdays": [
     3,
     5
    ],
    "usual_start": "08:00",
    "usual_end": "14:00",
    "section": "imatge"
   },
   {
    "id": "RM_SALA",
    "group_id": "SALA_RM",
    "name": "Sala RM",
    "building": "B",
    "capacity": 1,
    "usual_weekdays": [
     2,
     4
    ],
    "usual_start": "08:00",
    "usual_end": "14:00",
    "section": "imatge"
   }
  ]
 },
 "resources_calendar": {
  "_mock": true,
  "from": "2027-02-01",
  "to": "2027-02-07",
  "resources": [
   {
    "id": "NEU01",
    "name": "Neurologia 1",
    "group_id": "NEU",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "09:00",
      "end": "09:40",
      "status": "RESERVED",
      "appointment_id": "AP001",
      "participant_id": "P001"
     },
     {
      "date": "2027-02-01",
      "start": "09:40",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "12:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "12:30",
      "end": "13:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "13:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "09:00",
      "end": "10:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "10:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 11
     },
     {
      "date": "2027-02-02",
      "pct": 8
     },
     {
      "date": "2027-02-03",
      "pct": 25
     },
     {
      "date": "2027-02-04",
      "pct": 0
     }
    ]
   },
   {
    "id": "NEU02",
    "name": "Neurologia 2",
    "group_id": "NEU",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "09:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "09:00",
      "end": "10:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "10:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "09:00",
      "end": "10:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "10:00",
      "end": "11:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "11:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "09:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 0
     },
     {
      "date": "2027-02-03",
      "pct": 25
     },
     {
      "date": "2027-02-04",
      "pct": 17
     },
     {
      "date": "2027-02-05",
      "pct": 0
     }
    ]
   },
   {
    "id": "NPS01",
    "name": "Neuropsicologia 1",
    "group_id": "NPS",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "09:00",
      "end": "10:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "10:00",
      "end": "11:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "11:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "09:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "09:00",
      "end": "12:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "12:30",
      "end": "13:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "13:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 30
     },
     {
      "date": "2027-02-02",
      "pct": 10
     },
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-05",
      "pct": 20
     }
    ]
   },
   {
    "id": "NPS02",
    "name": "Neuropsicologia 2",
    "group_id": "NPS",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "11:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "11:30",
      "end": "13:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "09:00",
      "end": "10:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "10:30",
      "end": "13:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "13:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "13:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-02",
      "pct": 30
     },
     {
      "date": "2027-02-03",
      "pct": 30
     },
     {
      "date": "2027-02-04",
      "pct": 0
     },
     {
      "date": "2027-02-05",
      "pct": 0
     }
    ]
   },
   {
    "id": "INF01",
    "name": "Infermeria 1",
    "group_id": "ENF",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "08:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "08:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "12:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "12:30",
      "end": "13:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "13:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 8
     },
     {
      "date": "2027-02-02",
      "pct": 0
     },
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-04",
      "pct": 0
     },
     {
      "date": "2027-02-05",
      "pct": 17
     }
    ]
   },
   {
    "id": "INF02",
    "name": "Infermeria 2",
    "group_id": "ENF",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "12:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "12:30",
      "end": "13:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "13:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "12:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "12:30",
      "end": "13:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "13:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "09:30",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 17
     },
     {
      "date": "2027-02-02",
      "pct": 25
     },
     {
      "date": "2027-02-04",
      "pct": 17
     },
     {
      "date": "2027-02-05",
      "pct": 25
     }
    ]
   },
   {
    "id": "PET01",
    "name": "Equip i personal PET",
    "group_id": "PET",
    "building": "B",
    "slots": [
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-05",
      "pct": 0
     }
    ]
   },
   {
    "id": "RM01",
    "name": "Equip i personal RM",
    "group_id": "RM",
    "building": "B",
    "slots": [
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:00",
      "end": "10:00",
      "status": "RESERVED",
      "appointment_id": "AP002",
      "participant_id": "P001"
     },
     {
      "date": "2027-02-02",
      "start": "10:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-02",
      "pct": 17
     },
     {
      "date": "2027-02-04",
      "pct": 0
     }
    ]
   },
   {
    "id": "CON01",
    "name": "Consulta 1",
    "group_id": "CONS",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "09:00",
      "end": "09:40",
      "status": "RESERVED",
      "appointment_id": "AP001",
      "participant_id": "P001"
     },
     {
      "date": "2027-02-01",
      "start": "09:40",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "14:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "14:30",
      "end": "15:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "15:00",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "09:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "09:30",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "09:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "09:30",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "09:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "09:30",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 8
     },
     {
      "date": "2027-02-02",
      "pct": 6
     },
     {
      "date": "2027-02-03",
      "pct": 6
     },
     {
      "date": "2027-02-04",
      "pct": 6
     },
     {
      "date": "2027-02-05",
      "pct": 6
     }
    ]
   },
   {
    "id": "CON02",
    "name": "Consulta 2",
    "group_id": "CONS",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "14:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "14:30",
      "end": "15:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "15:30",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:00",
      "end": "10:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "10:30",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "14:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "14:30",
      "end": "15:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "15:30",
      "end": "16:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "14:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "14:30",
      "end": "16:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "14:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "14:30",
      "end": "16:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 12
     },
     {
      "date": "2027-02-02",
      "pct": 19
     },
     {
      "date": "2027-02-03",
      "pct": 12
     },
     {
      "date": "2027-02-04",
      "pct": 19
     },
     {
      "date": "2027-02-05",
      "pct": 19
     }
    ]
   },
   {
    "id": "NPSALA01",
    "name": "Sala neuropsicologia 1",
    "group_id": "SALA_NPS",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "13:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "13:30",
      "end": "14:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "14:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "08:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "08:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "08:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 14
     },
     {
      "date": "2027-02-02",
      "pct": 7
     },
     {
      "date": "2027-02-03",
      "pct": 7
     },
     {
      "date": "2027-02-04",
      "pct": 0
     },
     {
      "date": "2027-02-05",
      "pct": 7
     }
    ]
   },
   {
    "id": "NPSALA02",
    "name": "Sala neuropsicologia 2",
    "group_id": "SALA_NPS",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "13:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "13:30",
      "end": "14:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "14:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 0
     },
     {
      "date": "2027-02-02",
      "pct": 0
     },
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-04",
      "pct": 7
     },
     {
      "date": "2027-02-05",
      "pct": 0
     }
    ]
   },
   {
    "id": "BOX01",
    "name": "Box infermeria 1",
    "group_id": "BOX",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "13:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "13:30",
      "end": "14:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "14:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "13:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "13:30",
      "end": "15:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "09:00",
      "end": "10:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "10:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "09:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "08:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 14
     },
     {
      "date": "2027-02-02",
      "pct": 21
     },
     {
      "date": "2027-02-03",
      "pct": 14
     },
     {
      "date": "2027-02-04",
      "pct": 21
     },
     {
      "date": "2027-02-05",
      "pct": 7
     }
    ]
   },
   {
    "id": "BOX02",
    "name": "Box infermeria 2",
    "group_id": "BOX",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "13:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "13:30",
      "end": "15:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "09:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "09:00",
      "end": "10:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "10:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 21
     },
     {
      "date": "2027-02-02",
      "pct": 0
     },
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-04",
      "pct": 21
     },
     {
      "date": "2027-02-05",
      "pct": 14
     }
    ]
   },
   {
    "id": "CAD01",
    "name": "Cadira infusió 1",
    "group_id": "CADIRA",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "09:00",
      "end": "10:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "10:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "13:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "13:30",
      "end": "14:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "14:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "09:00",
      "end": "10:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "10:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 21
     },
     {
      "date": "2027-02-02",
      "pct": 14
     },
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-04",
      "pct": 14
     },
     {
      "date": "2027-02-05",
      "pct": 0
     }
    ]
   },
   {
    "id": "CAD02",
    "name": "Cadira infusió 2",
    "group_id": "CADIRA",
    "building": "A",
    "slots": [
     {
      "date": "2027-02-01",
      "start": "08:00",
      "end": "09:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-01",
      "start": "09:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:00",
      "end": "09:30",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:30",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "15:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "13:30",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "13:30",
      "end": "15:00",
      "status": "BUSY",
      "appointment_id": "ACTIVITAT_EXTERNA",
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-01",
      "pct": 14
     },
     {
      "date": "2027-02-02",
      "pct": 7
     },
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-04",
      "pct": 0
     },
     {
      "date": "2027-02-05",
      "pct": 21
     }
    ]
   },
   {
    "id": "PET_SALA",
    "name": "Sala PET",
    "group_id": "SALA_PET",
    "building": "B",
    "slots": [
     {
      "date": "2027-02-03",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-05",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-03",
      "pct": 0
     },
     {
      "date": "2027-02-05",
      "pct": 0
     }
    ]
   },
   {
    "id": "RM_SALA",
    "name": "Sala RM",
    "group_id": "SALA_RM",
    "building": "B",
    "slots": [
     {
      "date": "2027-02-02",
      "start": "08:00",
      "end": "09:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-02",
      "start": "09:00",
      "end": "10:00",
      "status": "RESERVED",
      "appointment_id": "AP002",
      "participant_id": "P001"
     },
     {
      "date": "2027-02-02",
      "start": "10:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     },
     {
      "date": "2027-02-04",
      "start": "08:00",
      "end": "14:00",
      "status": "FREE",
      "appointment_id": null,
      "participant_id": null
     }
    ],
    "occupancy": [
     {
      "date": "2027-02-02",
      "pct": 17
     },
     {
      "date": "2027-02-04",
      "pct": 0
     }
    ]
   }
  ]
 },
 "slots_dry_run": {
  "_mock": true,
  "affected_appointments": [
   {
    "id": "AP104",
    "participant_id": "P001",
    "visit_id": "S",
    "activity_id": "A04",
    "activity_name": "Avaluació neuropsicològica",
    "date": "2027-02-04",
    "start": "09:00",
    "end": "10:15",
    "resource_ids": [
     "NPS02",
     "NPSALA01"
    ],
    "location": {
     "building": "A",
     "room": "Sala neuropsicologia 1"
    },
    "status": "confirmed",
    "provisional": false
   }
  ],
  "requires_validation": true
 },
 "slots_saved": {
  "_mock": true,
  "saved": false,
  "proposal_id": "PR-015"
 },
 "studies": {
  "_mock": true,
  "items": [
   {
    "id": "NEURO-RUTA-02",
    "name": "NEURO-RUTA 02",
    "sponsor": "Promotor fictici",
    "protocol_version": "2.1",
    "status": "active",
    "participants_total": 10,
    "participants_by_status": {
     "screening": 10
    },
    "next_visit": "2027-02-01",
    "open_alerts": 4
   }
  ]
 },
 "study_created": {
  "_mock": true,
  "id": "MEMO-LITE",
  "name": "MEMO-LITE",
  "sponsor": "Promotor fictici 2",
  "protocol_version": null,
  "status": "draft",
  "participants_total": 0,
  "participants_by_status": {},
  "next_visit": null,
  "open_alerts": 0
 }
};
