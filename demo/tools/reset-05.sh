#!/usr/bin/env bash
# Remet la demande de demo a l'etape « offre recue » pour rejouer la sequence 05.
# Rien n'est efface : reservation, paiements, avis et notifications passent dans *_test_backup.
cd "$(dirname "$0")"
./mongo.sh '
const req = db.service_requests.findOne({ title: "Évier de cuisine bouché", status: { $ne: "CANCELLED" } });
const offer = db.offers.findOne({ requestId: req._id.toString() });
const bookings = db.bookings.find({ requestId: req._id.toString() }).toArray();
const move = (name, filter) => { const docs = db[name].find(filter).toArray(); if (docs.length) { db[name + "_test_backup"].insertMany(docs); db[name].deleteMany(filter); } return docs.length; };
const ids = bookings.map((b) => b._id.toString());
print("paiements", move("payments", { bookingId: { $in: ids } }));
print("avis", move("reviews", { bookingId: { $in: ids } }));
print("notifications", move("notifications", { type: { $ne: "OFFER_RECEIVED" }, createdAt: { $gt: offer.createdAt }, recipientId: { $in: [req.customerId, offer.providerId] } }));
print("reservations", move("bookings", { requestId: req._id.toString() }));
db.offers.updateOne({ _id: offer._id }, { $set: { status: "SUBMITTED" } });
db.service_requests.updateOne({ _id: req._id }, { $set: { status: "OPEN", offerRevision: 1 } });
print("ok");'
