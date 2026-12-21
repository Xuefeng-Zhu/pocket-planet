import { price } from '../server/monid.js'
import { designPrice } from '../server/designer.js'
export default function status(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.json({
    enabled: Boolean(process.env.MONID_API_KEY?.trim()),
    price: (price + designPrice).toFixed(5),
  })
}
