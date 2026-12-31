// Shown in the cart when no pickup or delivery day is left to choose.
export default function SoldOutNotice(){
 return <div className="dlv-soldout" role="status">
  <p className="dlv-soldout-title">Uitverkocht!</p>
  <p>Bestellen kan niet meer: we zijn uitverkocht voor dit seizoen.</p>
  <p>Bedankt voor alle bestellingen en tot volgend jaar!</p>
 </div>;
}
