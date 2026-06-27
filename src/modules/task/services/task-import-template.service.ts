import { Injectable } from '@nestjs/common'
import { EntityManager } from '@mikro-orm/core'
import { Farm } from '../../farm/entities/farm.entity'
import { TaskCategory } from '../../task-category/entities/task-category.entity'
import { User } from '../../user/entities/user.entity'
import { Crop } from '../../crop/entities/crop.entity'
import * as ExcelJS from 'exceljs'

// ── Column definitions ────────────────────────────────────────────────────────
const COLUMNS = [
  { header: 'Farm',           width: 24, kind: 'dropdown', hint: '↓ Select farm',                 listSource: 'farms',      required: true  },
  { header: 'Task Category',  width: 20, kind: 'dropdown', hint: '↓ Select category',             listSource: 'categories', required: true  },
  { header: 'Assignee',       width: 20, kind: 'dropdown', hint: '↓ Select assignee (username)',  listSource: 'assignees',  required: true  },
  { header: 'Scheduled Date', width: 18, kind: 'required', hint: 'YYYY-MM-DD e.g. 2024-03-16',    listSource: null,         required: true,  validation: 'date' },
  { header: 'Crop',           width: 18, kind: 'dropdown', hint: '↓ Select crop (optional)',      listSource: 'crops',      required: false },
  { header: 'Plot',           width: 18, kind: 'dropdown', hint: '↓ Select plot (optional)',      listSource: 'plots',      required: false },
  { header: 'Description',    width: 30, kind: 'manual',   hint: 'Short summary (max 500 chars)', listSource: null,         required: false },
  { header: 'Instructions',   width: 36, kind: 'manual',   hint: 'Detailed task instructions',    listSource: null,         required: false },
  { header: 'Priority',       width: 14, kind: 'dropdown', hint: '↓ low / medium / high / urgent',listSource: 'priorities', required: false },
] as const

// ── Style helpers ─────────────────────────────────────────────────────────────
const fill = (argb: string): ExcelJS.Fill =>
  ({ type: 'pattern', pattern: 'solid', fgColor: { argb } } as ExcelJS.Fill)

const KIND_FILL: Record<string, ExcelJS.Fill> = {
  required: fill('FFFFF7ED'),
  dropdown: fill('FFF0FDF4'),
  manual:   fill('FFFFFFFF'),
}

const border = (argb = 'FFE2E8F0'): Partial<ExcelJS.Borders> => ({
  top:    { style: 'thin', color: { argb } },
  bottom: { style: 'thin', color: { argb } },
  left:   { style: 'thin', color: { argb } },
  right:  { style: 'thin', color: { argb } },
})

@Injectable()
export class TaskTemplateService {
  constructor(private readonly em: EntityManager) {}

  async generateTemplate(): Promise<Buffer> {
    // ── Fetch live data from DB ─────────────────────────────────────────────
    const [farms, categories, users, crops] = await Promise.all([
      this.em.find(Farm, { deletedAt: null }, { orderBy: { name: 'ASC' } }),
      this.em.find(TaskCategory, { deletedAt: null }, { orderBy: { name: 'ASC' } }),
      this.em.find(User, { deletedAt: null }, { orderBy: { username: 'ASC' } }),
      this.em.find(Crop, { deletedAt: null }, { orderBy: { name: 'ASC' } }),
    ])

    // Plots are nested under farms
    const farmsWithPlots = await this.em.find(
      Farm,
      { deletedAt: null },
      { populate: ['plots'], orderBy: { name: 'ASC' } },
    )
    const allPlots = farmsWithPlots.flatMap((f) =>
      (f.plots?.getItems() ?? []).map((p) => p.name).filter((n): n is string => !!n),
    )

    const lists: Record<string, string[]> = {
      farms:      farms.map((f) => f.name).filter((n): n is string => !!n),
      categories: categories.map((c) => c.name).filter((n): n is string => !!n),
      assignees:  users.map((u) => u.username).filter((n): n is string => !!n),
      crops:      crops.map((c) => c.name).filter((n): n is string => !!n),
      plots:      allPlots,
      priorities: ['low', 'medium', 'high', 'urgent'],
    }

    // ── Build workbook ────────────────────────────────────────────────────
    const wb = new ExcelJS.Workbook()
    wb.creator = 'Task Import System'
    wb.created = new Date()

    // Main sheet MUST be first — sheetId=1 required for cross-sheet validation
    const ws = wb.addWorksheet('Task Import', {
      views: [{ state: 'frozen', ySplit: 3 }],
      pageSetup: { orientation: 'landscape', fitToPage: true },
    })

    // Hidden _Lists sheet second
    const listsWs = wb.addWorksheet('_Lists')
    listsWs.state = 'veryHidden'

    const usedSources = [
      ...new Set(COLUMNS.map((c) => c.listSource).filter(Boolean)),
    ] as string[]

    const listRanges: Record<string, string> = {}
    usedSources.forEach((key, i) => {
      const col    = String.fromCharCode(65 + i)
      const values = lists[key] ?? []
      values.forEach((v, r) => { listsWs.getCell(`${col}${r + 1}`).value = v })
      listRanges[key] = `_Lists!$${col}$1:$${col}$${values.length}`
      listsWs.getColumn(col).width = 28
    })

    const lastCol = String.fromCharCode(65 + COLUMNS.length - 1)

    // Row 1: Title
    ws.mergeCells(`A1:${lastCol}1`)
    const t     = ws.getCell('A1')
    t.value     = 'TASK IMPORT TEMPLATE'
    t.font      = { name: 'Arial', bold: true, size: 13, color: { argb: 'FF1E293B' } }
    t.fill      = fill('FFF8FAFC')
    t.alignment = { horizontal: 'center', vertical: 'middle' }
    ws.getRow(1).height = 30

    // Row 2: Legend
    ws.mergeCells(`A2:${lastCol}2`)
    const l     = ws.getCell('A2')
    l.value     = '🟠 Orange = required (type manually)      🟢 Green = click cell → dropdown opens      ⬜ White = optional'
    l.font      = { name: 'Arial', italic: true, size: 8, color: { argb: 'FF64748B' } }
    l.fill      = fill('FFF8FAFC')
    l.alignment = { horizontal: 'left', vertical: 'middle' }
    ws.getRow(2).height = 16

    // Row 3: Headers
    COLUMNS.forEach((col, i) => {
      const letter   = String.fromCharCode(65 + i)
      const cell     = ws.getCell(`${letter}3`)
      cell.value     = col.header
      cell.font      = { name: 'Arial', bold: true, size: 10, color: { argb: 'FFFFFFFF' } }
      cell.fill      = fill('FF1E293B')
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
      cell.border    = border('FF334155')
      ws.getColumn(letter).width = col.width
    })
    ws.getRow(3).height = 34

    // Rows 4–203: 200 empty data rows
    const DATA_START = 4
    const DATA_END   = 203

    // Find the Scheduled Date column letter once (used below for numFmt)
    const dateColIdx    = COLUMNS.findIndex((c) => 'validation' in c && c.validation === 'date')
    const dateColLetter = dateColIdx >= 0 ? String.fromCharCode(65 + dateColIdx) : null


    for (let r = DATA_START; r <= DATA_END; r++) {
      COLUMNS.forEach((col, i) => {
        const letter   = String.fromCharCode(65 + i)
        const cell     = ws.getCell(`${letter}${r}`)
        cell.font      = { name: 'Arial', size: 9, color: { argb: 'FF374151' } }
        cell.fill      = KIND_FILL[col.kind]
        cell.border    = border()
        cell.alignment = { vertical: 'middle' }
      })

      // Apply date number format to Scheduled Date column so Excel
      // shows its native calendar/date picker when user clicks the cell
      if (dateColLetter) {
        ws.getCell(`${dateColLetter}${r}`).numFmt = 'yyyy-mm-dd'
      }

      ws.getRow(r).height = 18
    }

    // ── Data validations ──────────────────────────────────────────────────
    COLUMNS.forEach((col, i) => {
      const letter = String.fromCharCode(65 + i)

      if (col.listSource && listRanges[col.listSource] && (lists[col.listSource]?.length ?? 0) > 0) {
        for (let r = DATA_START; r <= DATA_END; r++) {
          ws.getCell(`${letter}${r}`).dataValidation = {
            type:             'list',
            allowBlank:       true,
            formulae:         [listRanges[col.listSource]],
            showInputMessage: true,
            promptTitle:      col.header,
            prompt:           `Select a ${col.header} from the list.`,
            showErrorMessage: true,
            errorStyle:       col.required ? 'stop' : 'warning',
            errorTitle:       `Invalid ${col.header}`,
            error:            'Please select a value from the dropdown list.',
          }
        }
      }

      if ('validation' in col && col.validation === 'date') {
        for (let r = DATA_START; r <= DATA_END; r++) {
          ws.getCell(`${letter}${r}`).dataValidation = {
            type:             'date',
            operator:         'greaterThan',
            allowBlank:       true,
            formulae:         [new Date('2000-01-01') as any],
            showInputMessage: true,
            promptTitle:      '📅 Scheduled Date',
            prompt:           'Enter the date in YYYY-MM-DD format\ne.g. 2024-03-16\n\nTip: You can also type the date and Excel will recognise it automatically.',
            showErrorMessage: true,
            errorStyle:       'stop',
            errorTitle:       'Invalid Date',
            error:            'Please enter a valid date in YYYY-MM-DD format (e.g. 2024-03-16).',
          }
        }
      }
    })

    // ── Return buffer ─────────────────────────────────────────────────────
    const buffer = await wb.xlsx.writeBuffer()
    return Buffer.from(buffer)
  }
}