'use client'

// Shim (v1.1): Multi-select is now the DS component (DS 133:598 + 133:599) in `@/components/nabdi/multi-select`.
// Same names and props: { id, options, value, onChange, labels: { placeholder, search, empty }, invalid, disabled,
// 'aria-labelledby' }; the new labels (title, selected, clear, apply) are optional with defaults from common.multiSelect.
export { MultiSelect, BranchesMultiSelect } from '@/components/nabdi/multi-select'
