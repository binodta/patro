# patro

A fast, ad-free Nepali (Bikram Sambat) calendar: today's date, month view,
BS ↔ AD converter, festivals and holidays, and calendar subscriptions. It is
built for **400bc.com**, a mobile app, and home-screen widgets.

The design is in [`.arch/0001-nepali-calendar.md`](.arch/0001-nepali-calendar.md).

## What's here

| Path | What it is |
|---|---|
| `bsdate/` | BS ↔ AD conversion for BS 1992–2090 (AD 1935–2034). BS 2085+ is provisional |
| `festivals/` | Bundled tithi, festival and holiday data, BS 2082–2083 |
| `cmd/patro-gen/` | Generates the static data every client reads |
| `data/` | Generated output: month ranges, events, a golden test fixture, and ICS feeds |

## Develop

```sh
go test ./...
go run ./cmd/patro-gen    # then commit data/
```

Requires Go 1.26.

## Licence

MIT. See [LICENSE](LICENSE). Calendar data and algorithm attributions are in
[THIRD_PARTY_ATTRIBUTIONS.md](THIRD_PARTY_ATTRIBUTIONS.md).
