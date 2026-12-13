'use client'

// Owned by builder agent B: Tabs, chips, feedback, data display, Supply widgets.
import {
  TabsSection,
  FilterChipSection,
  AlertSection,
  ToastSection,
  EmptySection,
  ProgressSection,
  SkeletonSection,
  CardSection,
  AvatarSection,
  SeparatorSection,
  TooltipSection,
  AccordionSection,
  CollapsibleSection,
} from './b-feedback'
import { TableSection, PaginationSection, StatCardSection, ChartCardSection, StepperSection, PageHeaderSection } from './b-data'

export function ShowcaseB() {
  return (
    <>
      <PageHeaderSection />
      <TabsSection />
      <FilterChipSection />
      <StatCardSection />
      <ChartCardSection />
      <TableSection />
      <PaginationSection />
      <StepperSection />
      <AlertSection />
      <ToastSection />
      <EmptySection />
      <ProgressSection />
      <SkeletonSection />
      <CardSection />
      <AvatarSection />
      <SeparatorSection />
      <TooltipSection />
      <AccordionSection />
      <CollapsibleSection />
    </>
  )
}
