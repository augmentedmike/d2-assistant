import { invoke } from '@tauri-apps/api/core'

export interface CharacterListing {
  path: string
  name: string
  class: string
  level: number
  file_size: number
  modified: number
  backup_warning: string | null
}

export interface CharacterBackupVersion {
  id: number
  created_at: number
  file_size: number
}

export interface CharacterBuildData {
  class_code: string
  skill_levels: number[]
}

export interface CharacterData {
  name: string
  class: string
  level: number
  save_version: number
  experience: number
  strength: number
  dexterity: number
  vitality: number
  energy: number
  life: number
  mana: number
  stamina: number
  gold: number
  stash_gold: number
  stat_points: number
  skill_points: number
  file_size: number
  stats_validated: boolean
  equipped_items: EquippedItem[]
}

export interface EquippedItem {
  code: string
  name: string
  item_type: string
  slot: string
  identified: boolean
  ethereal: boolean
  socketed: boolean
  variable_gfx_id: number | null
}

export interface CharacterStorageItem {
  item_index: number
  code: string
  variable_gfx_id: number | null
  name: string
  seed: number
  fingerprint: string
  details: string[]
  appraisal: ItemAppraisal | null
  x: number
  y: number
  width: number
  height: number
}

export interface CharacterStorageItems {
  inventory: CharacterStorageItem[]
  stash: CharacterStorageItem[]
  equipped: CharacterEquippedItem[]
}

export interface CharacterStorageDeleteResult {
  deleted: number
}

export interface CharacterEquippedItem {
  item_index: number
  code: string
  variable_gfx_id: number | null
  name: string
  slot: string
  identified: boolean
  appraisal: ItemAppraisal | null
}

export interface StashData {
  file_size: number
  item_count: number
  gold: number
}

export interface BankItem {
  id: number
  base_item: string
  affixes_json: string
  level_req: number
  class_req: string
  sockets: number
  icon_path: string | null
  variable_gfx_id: number | null
  source_character: string
  banked_at: number
  updated_at: number
  has_item_data: boolean
  transferred_to: string | null
}

export interface AppraisedProperty {
  stat: string
  layer: number
  value: number
  minimum: number | null
  maximum: number | null
  percentile: number | null
  range_status: string
}

export interface AppraisalAffix {
  id: number
  kind: string
  name: string
  level: number | null
  max_level: number | null
  required_level: number | null
  group: number | null
  item_types: string[]
  properties: { code: string; parameter: number | null; minimum: number | null; maximum: number | null }[]
}

export interface ItemAppraisal {
  code: string
  base_item: string
  item_type: string
  item_level: number
  quality: string
  identified: boolean
  runeword: boolean
  named_item: { id: number; name: string; base_code: string; required_level: number | null; properties: AppraisalAffix['properties'] } | null
  affixes: AppraisalAffix[]
  properties: AppraisedProperty[]
}

export interface BankImportResult {
  items: BankItem[]
  backup_path: string | null
  source_cleared: boolean
  source_warning: string | null
}

export interface BankDepositResult {
  moved: number
  duplicates: string[]
}

export interface BankDuplicateItem {
  id: number
  base_item: string
  source_character: string
  transferred_to: string | null
}

export interface BankDuplicateGroup {
  code: string
  seed: number
  items: BankDuplicateItem[]
}

export type NewBankItem = {
  base_item: string
  affixes_json: string
  level_req: number
  class_req: string
  sockets: number
  icon_path: string | null
  source_character: string
}

type ParseResult<T> = { type: 'Ok'; data: T } | { type: 'Err'; data: string }

export async function getAppSetting(key: string): Promise<string | null> {
  return await invoke<string | null>('get_app_setting', { key })
}

export async function isDiabloRunning(): Promise<boolean> {
  return await invoke<boolean>('is_diablo_running')
}

export async function setAppSetting(key: string, value: string): Promise<void> {
  await invoke<void>('set_app_setting', { key, value })
}

export async function writeDiagLog(line: string): Promise<void> {
  await invoke<void>('write_diag_log', { line })
}

function unwrapParseResult<T>(result: ParseResult<T>): T {
  if (result.type === 'Err') {
    throw new Error(result.data)
  }
  return result.data
}

export async function scanCharacters(
  dir: string,
  autoBackups: boolean,
): Promise<CharacterListing[]> {
  return unwrapParseResult(
    await invoke<ParseResult<CharacterListing[]>>('scan_characters', { dir, autoBackups }),
  )
}

export async function characterBackupHistory(characterPath: string): Promise<CharacterBackupVersion[]> {
  return await invoke<CharacterBackupVersion[]>('character_backup_history', { characterPath })
}

export async function characterRestoreBackup(characterPath: string, backupId: number): Promise<string> {
  return await invoke<string>('character_restore_backup', { characterPath, backupId })
}

export async function characterBuildData(characterPath: string): Promise<CharacterBuildData> {
  return await invoke<CharacterBuildData>('character_build_data', { characterPath })
}

export async function editCharacterBuild(
  characterPath: string,
  attributes: [number, number, number, number],
  skillLevels: number[],
): Promise<string> {
  return await invoke<string>('edit_character_build', { characterPath, attributes, skillLevels })
}

export async function editCharacterGold(
  characterPath: string,
  carriedGold: number,
  stashGold: number,
): Promise<string> {
  return await invoke<string>('edit_character_gold', {
    characterPath,
    carriedGold,
    stashGold,
  })
}

export async function parseCharacter(path: string): Promise<CharacterData> {
  return unwrapParseResult(
    await invoke<ParseResult<CharacterData>>('parse_character', { path }),
  )
}

export async function characterStorageItems(path: string): Promise<CharacterStorageItems> {
  return await invoke<CharacterStorageItems>('character_storage_items', { characterPath: path })
}

export async function parseStash(path: string): Promise<StashData> {
  return unwrapParseResult(
    await invoke<ParseResult<StashData>>('parse_stash', { path }),
  )
}

/** Bank commands return Tauri Result — Ok value resolves, Err rejects the promise. */
export async function bankAddItem(item: NewBankItem): Promise<BankItem> {
  return await invoke<BankItem>('bank_add_item', item)
}

export async function bankGetItems(): Promise<BankItem[]> {
  return await invoke<BankItem[]>('bank_get_items')
}

export async function bankAppraiseItem(id: number): Promise<ItemAppraisal> {
  return await invoke<ItemAppraisal>('bank_appraise_item', { id })
}

export async function bankFindDuplicates(): Promise<BankDuplicateGroup[]> {
  return await invoke<BankDuplicateGroup[]>('bank_find_duplicates')
}

export async function bankDeleteItem(id: number): Promise<void> {
  await invoke<void>('bank_delete_item', { id })
}

/** Back up and move every complete item record from a selected D2X stash into the bank. */
export async function bankImportStashItems(stashPath: string): Promise<BankImportResult> {
  return await invoke<BankImportResult>('bank_import_stash_items', { stashPath })
}

/** Move all items from a character's personal stash or carried inventory into the shared bank. */
export async function bankDepositCharacterItems(
  characterPath: string,
  source: 'stash' | 'inventory',
  selectedItems: Pick<CharacterStorageItem, 'item_index' | 'code' | 'seed' | 'fingerprint'>[],
): Promise<BankDepositResult> {
  return await invoke<BankDepositResult>('bank_deposit_character_items', { characterPath, source, selectedItems })
}

/** Back up and permanently delete selected inventory or private-stash items from a character. */
export async function characterDeleteStorageItems(
  characterPath: string,
  source: 'stash' | 'inventory',
  selectedItems: Pick<CharacterStorageItem, 'item_index' | 'code' | 'seed' | 'fingerprint'>[],
): Promise<CharacterStorageDeleteResult> {
  return await invoke<CharacterStorageDeleteResult>('character_delete_storage_items', {
    characterPath,
    source,
    selectedItems,
  })
}

export async function bankExportItems(
  itemIds: number[],
  characterPath: string,
  destination: 'inventory' | 'stash',
): Promise<string> {
  return await invoke<string>('bank_export_items', {
    itemIds,
    characterPath,
    destination,
  })
}

export interface CraftBase {
  code: string
  name: string
  item_type: string
  max_sockets: number
  level_req: number
}

export interface CraftAffixOption {
  id: number
  name: string
  required_level: number
  item_types: string[]
}

export interface CraftSkillOption {
  id: number
  name: string
  class: string
}

export interface CraftingCatalog {
  bases: CraftBase[]
  prefixes: CraftAffixOption[]
  suffixes: CraftAffixOption[]
  skills: CraftSkillOption[]
}

export interface CraftSkill {
  id: number
  level: number
}

export interface CraftRequest {
  code: string
  quality: 'normal' | 'magic' | 'rare'
  prefix: number | null
  suffix: number | null
  sockets: number
  ethereal: boolean
  skills: CraftSkill[]
}

export async function craftingOptions(baseCode?: string): Promise<CraftingCatalog> {
  return await invoke<CraftingCatalog>('crafting_options', { baseCode: baseCode ?? null })
}

export async function craftItem(request: CraftRequest): Promise<BankItem> {
  return await invoke<BankItem>('craft_item', { request })
}
