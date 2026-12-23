// Visit detail parts + the visit overlays (builder B, Wave 4). Builder A's Visits row menu imports the overlays from
// '@/components/portal/home-care/visit':
//   <SubstituteDialog visit={row} open onOpenChange onDone />      «بدّل الممارس» (approval request to the patient)
//   <VisitCancelOptionsDialog visit={row} open onOpenChange mode? today onDone />  v1.3 «وش تبي تسوي بزيارة …؟»
//   <WithdrawOfferAlert visit={row} open onOpenChange today onDone />           v1.3 «تسحب الاقتراح؟»
//   <SendTrackingLinkDialog visit={row} open onOpenChange onDone /> channel picker + «أرسل الرابط»
//   <MessageDialog visit={row} open onOpenChange onDone />         «راسل …» (practitioner app)
//   useSendTrackingLink() → { send(visit, channels?), pending }    one click, every available channel (row menu)
//   useCallPractitioner() → { call(visit), pending }               masked bridge call (toast)
// `visit` = a visitRow (visitsPage / dispatchFor) or visitDetail().visit. onDone(result) runs after the toast; the
// page data refreshes by itself (router.refresh in useModuleAction).
export {
  SubstituteDialog,
  SendTrackingLinkDialog,
  MessageDialog,
  useSendTrackingLink,
  useCallPractitioner,
} from './overlays'
export { VisitCancelOptionsDialog } from './cancel-options-dialog'
export { WithdrawOfferAlert } from './withdraw-offer-alert'
