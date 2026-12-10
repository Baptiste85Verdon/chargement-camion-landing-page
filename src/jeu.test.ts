import { describe, expect, it } from 'vitest'
import { ARTICLES, CASES_TOTALES, remplissage, resoudre, verifier } from './jeu'

describe('mini-jeu de chargement', () => {
  it('les articles remplissent exactement le camion', () => {
    const cases = ARTICLES.reduce((s, a) => s + a.longueur * a.largeur, 0)
    expect(cases).toBe(CASES_TOTALES)
  })

  it('refuse un article qui sort du camion ou en chevauche un autre', () => {
    expect(verifier({ id: 'a1', colonne: 8, rangee: 0, tourne: false }, [])).toEqual({
      permis: false,
      raison: 'horsCamion',
    })
    const posee = { id: 'a1', colonne: 0, rangee: 0, tourne: false }
    expect(verifier({ id: 'a3', colonne: 2, rangee: 1, tourne: false }, [posee])).toEqual({
      permis: false,
      raison: 'chevauchement',
    })
    expect(verifier({ id: 'a3', colonne: 4, rangee: 0, tourne: false }, [posee]).permis).toBe(true)
  })

  it('le solveur trouve un chargement à 100 %', () => {
    const solution = resoudre()
    expect(solution).not.toBeNull()
    expect(solution).toHaveLength(ARTICLES.length)
    expect(remplissage(solution ?? [])).toBe(100)
  })
})
