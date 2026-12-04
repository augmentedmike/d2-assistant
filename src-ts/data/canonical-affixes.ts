// Canonical Diablo II item affix names, based on the Diablo Wiki
// Category:Magical_attribute (https://diablo.fandom.com/wiki/Category:Magical_attribute)
// and ItemStatCost.txt stat mappings.
//
// These are the canonical display names used in the affix filter.
// They are NOT derived from bank items — they come from this table,
// so affixes like "Life Steal" always appear as options even if no
// bank item currently has them.
//
// Each entry maps a canonical display name to the raw stat identifier(s)
// that produce it, so bank items with raw names like "Lifedrainmindam +5"
// are matched to "Life Steal".

export type CanonicalAffix = {
  /** Display name shown in the affix filter */
  label: string
  /** Raw stat identifier(s) from ItemStatCost.txt that map to this label */
  statIds: string[]
}

/**
 * Canonical affix list for Diablo II: Lord of Destruction (classic 1.13).
 * Based on the Diablo Wiki Category:Magical_attribute.
 *
 * Character attributes (Strength, Dexterity, Vitality, Energy) and
 * character stats (Level, Experience, Gold) are excluded — they are not
 * item affixes. Skills (Life Tap, etc.) are also excluded.
 */
export const CANONICAL_AFFIXES: CanonicalAffix[] = [
  // Resistances
  { label: 'Fire resistance', statIds: ['fireresist', 'maxfireresist', 'item_resist_fire_perlevel', 'item_resist_fire_bytime'] },
  { label: 'Cold resistance', statIds: ['coldresist', 'maxcoldresist', 'item_resist_cold_perlevel', 'item_resist_cold_bytime'] },
  { label: 'Lightning resistance', statIds: ['lightresist', 'maxlightresist', 'item_resist_ltng_perlevel', 'item_resist_ltng_bytime'] },
  { label: 'Poison resistance', statIds: ['poisonresist', 'maxpoisonresist', 'item_resist_pois_perlevel', 'item_resist_pois_bytime'] },
  { label: 'Magic resistance', statIds: ['magicresist', 'maxmagicresist'] },
  { label: 'Fire Absorb', statIds: ['item_absorbfire', 'item_absorbfire_percent', 'item_absorb_fire_perlevel', 'item_absorb_fire_bytime'] },
  { label: 'Lightning Absorb', statIds: ['item_absorblight', 'item_absorblight_percent', 'item_absorb_ltng_perlevel', 'item_absorb_ltng_bytime'] },
  { label: 'Cold Absorb', statIds: ['item_absorbcold', 'item_absorbcold_percent', 'item_absorb_cold_perlevel', 'item_absorb_cold_bytime'] },
  { label: 'Magic Absorb', statIds: ['item_absorbmagic', 'item_absorbmagic_percent', 'item_absorb_pois_perlevel', 'item_absorb_pois_bytime'] },

  // Life Steal / Mana Steal
  { label: 'Life Steal', statIds: ['lifedrainmindam', 'lifedrainmaxdam', 'progressive_steal'] },
  { label: 'Mana Steal', statIds: ['manadrainmindam', 'manadrainmaxdam'] },

  // Life / Mana
  { label: 'Life', statIds: ['maxhp', 'item_maxhp_percent', 'item_hp_perlevel', 'item_hp_bytime'] },
  { label: 'Mana', statIds: ['maxmana', 'item_maxmana_percent', 'item_mana_perlevel', 'item_mana_bytime'] },
  { label: 'Life Per Level', statIds: ['item_hp_perlevel'] },
  { label: 'Mana Per Level', statIds: ['item_mana_perlevel'] },
  { label: 'Life & Mana Per Level', statIds: ['item_hp_perlevel', 'item_mana_perlevel'] },
  { label: 'Life Regeneration', statIds: ['hpregen', 'item_regenstamina_perlevel'] },
  { label: 'Mana Regeneration', statIds: ['manarecoverybonus', 'item_regenstamina_perlevel'] },
  { label: 'Life After Each Kill', statIds: ['item_healafterkill'] },
  { label: 'Mana After Each Kill', statIds: ['item_manaafterkill'] },
  { label: 'Life After Each Demon Kill', statIds: ['item_healafterdemonkill'] },

  // Combat
  { label: 'Knockback', statIds: ['item_knockback'] },
  { label: 'Open Wounds', statIds: ['item_openwounds', 'item_openwounds_perlevel', 'item_openwounds_bytime'] },
  { label: 'Crushing Blow', statIds: ['item_crushingblow', 'item_crushingblow_perlevel', 'item_crushingblow_bytime'] },
  { label: 'Deadly Strike', statIds: ['item_deadlystrike', 'item_deadlystrike_perlevel', 'item_deadlystrike_bytime'] },
  { label: 'Cannot Be Frozen', statIds: ['item_cannotbefrozen'] },
  { label: 'Indestructible', statIds: ['item_indesctructible'] },
  { label: 'Freeze', statIds: ['item_freeze'] },
  { label: 'Chill', statIds: ['item_slow'] },
  { label: 'Slow', statIds: ['item_slow'] },
  { label: 'Stun Length', statIds: ['stunlength'] },
  { label: 'Prevent Monster Heal', statIds: ['item_preventheal'] },
  { label: 'Slain Monsters Rest in Peace', statIds: ['item_restinpeace'] },
  { label: 'Ignore Target Defense', statIds: ['item_ignoretargetac'] },
  { label: 'Damage Target Defense', statIds: ['item_damagetargetac'] },
  { label: 'Attacker Takes Damage', statIds: ['item_attackertakesdamage', 'item_thorns_perlevel', 'item_thorns_bytime'] },
  { label: 'Attacker Takes Lightning Damage', statIds: ['item_attackertakeslightdamage'] },
  { label: 'Damage Taken Goes to Mana', statIds: ['item_damagetomana'] },

  // Attack / Cast / Block rates
  { label: 'Increased Attack Speed', statIds: ['item_fasterattackrate'] },
  { label: 'Faster Cast Rate', statIds: ['item_fastercastrate'] },
  { label: 'Faster Hit Recovery', statIds: ['item_fastergethitrate'] },
  { label: 'Faster Block Rate', statIds: ['item_fasterblockrate'] },
  { label: 'Faster Run/Walk', statIds: ['item_fastermovevelocity'] },
  { label: 'Attack Rating', statIds: ['tohit', 'item_tohit_percent', 'item_tohit_perlevel', 'item_tohitpercent_perlevel'] },
  { label: 'Attack Rating Against Demons', statIds: ['item_demon_tohit', 'item_tohit_demon_perlevel', 'item_tohit_demon_bytime'] },
  { label: 'Attack Rating Against Undead', statIds: ['item_undead_tohit', 'item_tohit_undead_perlevel', 'item_tohit_undead_bytime'] },
  { label: 'Damage to Demons Percent', statIds: ['item_demondamage_percent', 'item_damage_demon_perlevel', 'item_damage_demon_bytime'] },
  { label: 'Damage to Undead Percent', statIds: ['item_undeaddamage_percent', 'item_damage_undead_perlevel', 'item_damage_undead_bytime'] },

  // Damage
  { label: 'Minimum Damage', statIds: ['mindamage', 'secondary_mindamage', 'item_normaldamage'] },
  { label: 'Maximum Damage', statIds: ['maxdamage', 'secondary_maxdamage'] },
  { label: 'Enhanced Damage', statIds: ['damagepercent'] },
  { label: 'Fire Minimum Damage', statIds: ['firemindam'] },
  { label: 'Fire Maximum Damage', statIds: ['firemaxdam'] },
  { label: 'Lightning Minimum Damage', statIds: ['lightmindam'] },
  { label: 'Lightning Maximum Damage', statIds: ['lightmaxdam'] },
  { label: 'Magic Minimum Damage', statIds: ['magicmindam'] },
  { label: 'Magic Maximum Damage', statIds: ['magicmaxdam'] },
  { label: 'Cold Minimum Damage', statIds: ['coldmindam'] },
  { label: 'Cold Maximum Damage', statIds: ['coldmaxdam'] },
  { label: 'Poison Minimum Damage', statIds: ['poisonmindam'] },
  { label: 'Poison Maximum Damage', statIds: ['poisonmaxdam'] },
  { label: 'Life Drain Minimum Damage', statIds: ['lifedrainmindam'] },
  { label: 'Life Drain Maximum Damage', statIds: ['lifedrainmaxdam'] },
  { label: 'Mana Drain Minimum Damage', statIds: ['manadrainmindam'] },
  { label: 'Mana Drain Maximum Damage', statIds: ['manadrainmaxdam'] },
  { label: 'Stamina Drain Minimum Damage', statIds: ['stamdrainmindam'] },
  { label: 'Stamina Drain Maximum Damage', statIds: ['stamdrainmaxdam'] },

  // Defense / Armor
  { label: 'Defense', statIds: ['armorclass', 'item_armor_percent', 'item_armor_perlevel', 'item_armor_bytime'] },
  { label: 'Armor Percent', statIds: ['item_armorpercent_perlevel', 'item_armorpercent_bytime'] },
  { label: 'Maximum Durability', statIds: ['maxdurability', 'item_maxdurability_percent'] },
  { label: 'Indestructible', statIds: ['item_indesctructible'] },
  { label: 'Replenish Durability', statIds: ['item_replenish_durability'] },
  { label: 'Replenish Quantity', statIds: ['item_replenish_quantity'] },
  { label: 'Extra Stack', statIds: ['item_extra_stack'] },

  // Magic Find / Gold Find
  { label: 'Better Chance of Getting Magic Items', statIds: ['item_magicbonus', 'item_find_magic_perlevel', 'item_find_magic_bytime'] },
  { label: 'Extra Gold from Monsters', statIds: ['item_goldbonus', 'item_find_gold_perlevel', 'item_find_gold_bytime'] },
  { label: 'Gem Find per Level', statIds: ['item_find_gems_perlevel', 'item_find_gems_bytime'] },

  // Skills
  { label: 'Class Skills', statIds: ['item_addclassskills'] },
  { label: 'All Skills', statIds: ['item_allskills'] },
  { label: 'Non-Class Skill', statIds: ['item_nonclassskill'] },
  { label: 'Skill Tab', statIds: ['item_addskill_tab'] },
  { label: 'Skill on Attack', statIds: ['item_skillonattack'] },
  { label: 'Skill on Kill', statIds: ['item_skillonkill'] },
  { label: 'Skill on Death', statIds: ['item_skillondeath'] },
  { label: 'Skill When Struck', statIds: ['item_skillonhit', 'item_skillongethit'] },
  { label: 'Skill on Level Up', statIds: ['item_skillonlevelup'] },
  { label: 'Charged Skill', statIds: ['item_charged_skill'] },
  { label: 'Single Skill', statIds: ['item_singleskill'] },

  // Other
  { label: 'Throwing', statIds: ['item_throwable'] },
  { label: 'Elemental Skill Damage', statIds: ['item_elemskill'] },
  { label: 'Stupidity', statIds: ['item_stupidity'] },
  { label: 'Poison Length Reduced', statIds: ['item_poisonlengthresist'] },
  { label: 'Half Freeze Duration', statIds: ['item_halffreezeduration'] },
  { label: 'Slower Stamina Drain', statIds: ['item_staminadrainpct'] },
  { label: 'Light Radius', statIds: ['item_lightradius'] },
  { label: 'Light Color', statIds: ['item_lightcolor'] },
  { label: 'Requirements Percent', statIds: ['item_req_percent'] },
  { label: 'Level Requirement', statIds: ['item_levelreq', 'item_levelreqpct'] },
  { label: 'Number of Sockets', statIds: ['item_numsockets'] },
  { label: 'Double Herb Duration', statIds: ['item_doubleherbduration'] },
  { label: 'Time Duration', statIds: ['item_timeduration'] },
  { label: 'Reduce Vendor Prices', statIds: ['item_reducedprices'] },
  { label: 'Find Item', statIds: ['item_find_item'] },
  { label: 'Reanimate', statIds: ['item_reanimate'] },
  { label: 'Pierce', statIds: ['item_pierce'] },
  { label: 'Fires Magic Arrows', statIds: ['item_magicarrow'] },
  { label: 'Fires Explosive Arrows', statIds: ['item_explosivearrow'] },
  { label: 'Kick Damage', statIds: ['item_kickdamage', 'item_kick_damage_perlevel', 'item_kick_damage_bytime'] },
  { label: 'Throwable', statIds: ['item_throwable'] },
  { label: 'Extra Blood', statIds: ['item_extrablood'] },
  { label: 'Aura', statIds: ['item_aura'] },
  { label: 'Damage Aura', statIds: ['damageaura'] },
  { label: 'Stamina', statIds: ['maxstamina', 'item_maxstamina_percent', 'item_stamina_perlevel', 'item_stamina_bytime'] },
  { label: 'Stamina Regeneration per Level', statIds: ['staminarecoverybonus', 'item_regenstamina_perlevel', 'item_regenstamina_bytime'] },
  { label: 'Gold Find per Level', statIds: ['item_find_gold_perlevel', 'item_find_gold_bytime'] },
  { label: 'Magic Find per Level', statIds: ['item_find_magic_perlevel', 'item_find_magic_bytime'] },
  { label: 'Add Sockets', statIds: ['item_numsockets'] },
  { label: 'Attack Rating vs. Demons', statIds: ['item_demon_tohit', 'item_tohit_demon_perlevel', 'item_tohit_demon_bytime'] },
  { label: 'Attack Rating vs. Undead', statIds: ['item_undead_tohit', 'item_tohit_undead_perlevel', 'item_tohit_undead_bytime'] },
  { label: 'Damage to Demons Percent', statIds: ['item_demondamage_percent', 'item_damage_demon_perlevel', 'item_damage_demon_bytime'] },
  { label: 'Damage to Undead Percent', statIds: ['item_undeaddamage_percent', 'item_damage_undead_perlevel', 'item_damage_undead_bytime'] },
  { label: 'Enhanced Defense', statIds: ['item_armor_percent', 'item_armorpercent_perlevel', 'item_armorpercent_bytime'] },
  { label: 'Enhanced Damage', statIds: ['damagepercent'] },
  { label: 'Maximum Damage', statIds: ['maxdamage', 'secondary_maxdamage'] },
  { label: 'Minimum Damage', statIds: ['mindamage', 'secondary_mindamage', 'item_normaldamage'] },
  { label: 'Monster Flee', statIds: ['stupidity'] },
  { label: 'Extra Gold from Monsters', statIds: ['item_goldbonus', 'item_find_gold_perlevel', 'item_find_gold_bytime'] },
  { label: 'Light Radius', statIds: ['item_lightradius'] },
  { label: 'Requirements -15%', statIds: ['item_req_percent'] },
  { label: 'Dexterity', statIds: ['dexterity', 'item_dexterity_perlevel', 'item_dexterity_bytime'] },
  { label: 'Strength', statIds: ['strength', 'item_strength_perlevel', 'item_strength_bytime'] },
  { label: 'Vita', statIds: ['maxhp', 'item_maxhp_percent', 'item_hp_perlevel', 'item_hp_bytime'] },
  { label: 'Sustenance', statIds: ['maxhp', 'item_maxhp_percent', 'item_hp_perlevel', 'item_hp_bytime'] },
  // Gem types — matched by item base name, not by stat ID
  { label: 'Ruby', statIds: [] },
  { label: 'Topaz', statIds: [] },
  { label: 'Sapphire', statIds: [] },
  { label: 'Emerald', statIds: [] },
  { label: 'Diamond', statIds: [] },
  { label: 'Amethyst', statIds: [] },
  { label: 'Skull', statIds: [] },
]

/**
 * Returns the canonical display label for a raw stat identifier, or undefined
 * if the stat is not a known item affix.
 */
export function canonicalAffixLabel(statId: string): string | undefined {
  const entry = CANONICAL_AFFIXES.find((affix) => affix.statIds.includes(statId))
  return entry?.label
}

/**
 * Returns all canonical affix labels, sorted alphabetically.
 */
export function canonicalAffixLabels(): string[] {
  return CANONICAL_AFFIXES.map((a) => a.label).sort((a, b) => a.localeCompare(b))
}
