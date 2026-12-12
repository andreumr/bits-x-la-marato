# Frontend d'AssaigHub · guia ràpida

Vista de coordinació feta amb React (Vite). Llegeix les dades amb `src/api.js`: mentre `USE_MOCK = true`, fa servir els JSON de `public/mock/`.

## On és cada cosa

| Fitxer | Què hi ha |
| --- | --- |
| `src/styles.css` | **Tota l'estètica**: colors (`:root`), tipografia, targetes, xips, botons, cites. Per retocar el disseny, comença aquí. |
| `src/lib.jsx` | Navegació, càrrega de dades (`useApi`), dates en català, colors de cada tipus d'alerta i peces petites (capçaleres, «Carregant…»). |
| `src/App.jsx` | Barra lateral i llista de rutes. |
| `src/pages/Inici.jsx` | `#/` · tots els estudis, amb filtre per estudi |
| `src/pages/Estudis.jsx` | `#/estudis` |
| `src/pages/Estudi.jsx` | `#/estudis/NEURO-RUTA-02` · resum de l'estudi i pestanyes |
| `src/pages/Participants.jsx` | `#/estudis/NEURO-RUTA-02/participants` · dies a l'hospital i taula amb alertes |
| `src/pages/Ruta.jsx` | `#/participants/P001` · finestres, setmana a setmana, cites afectades en vermell |
| `src/pages/Propostes.jsx` | `#/propostes` · safata |
| `src/pages/Proposta.jsx` | `#/propostes/PR-012` · alternatives, què canvia, validar o rebutjar; cas inviable (PR-013) |
| `src/pages/Agenda.jsx` | `#/agenda` · ocupació dels recursos i botons per simular E01–E06 |
| `src/pages/Historial.jsx` | `#/historial` |

## Colors de les alertes

Vermell = cal resoldre-ho ara (crítica, conflicte, per validar). Taronja = vigilar (preventiva, operativa). Es defineixen a `ALERTA` dins de `src/lib.jsx`.

## Pendent

Assistent de protocol (E11), vista del responsable de secció i vista mòbil del participant.
