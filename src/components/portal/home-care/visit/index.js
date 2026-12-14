// Visit detail parts + the visit overlays (builder B, Wave 4). Builder A's Visits row menu imports the overlays from
// '@/components/portal/home-care/visit':
//   <SubstituteDialog visit={row} open onOpenChange onDone />      «بدّل الممارس» (approval request to the patient)
//   <CancelVisitAlert visit={row} open onOpenChange onDone />      «تلغي زيارة …؟» (destructive)
//   <SendTrackingLinkDialog visit={row} open onOpenChange onDone /> channel picker + «أرسل الرابط»
//   <MessageDialog visit={row} open onOpenChange onDone />         «راسل …» (practitioner app)
//   useSendTrackingLink() → { send(visit, channels?), pending }    one click, every available channel (row menu)
//   useCallPractitioner() → { call(visit), pending }               masked bridge call (toast)
// `visit` = a visitRow (visitsPage / dispatchFor) or visitDetail().visit. onDone(result) runs after the toast; the
// page data refreshes by itself (router.refresh in useModuleAction).
export {
  SubstituteDialog,
  CancelVisitAlert,
  SendTrackingLinkDialog,
  MessageDialog,
  useSendTrackingLink,
  useCallPractitioner,
} from './overlays'
