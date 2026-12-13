#!/usr/bin/env bash
# Remet en ligne le service signale de la sequence 07 et range ses signalements (copies dans *_test_backup).
cd "$(dirname "$0")"
./mongo.sh '
const s = db.services.findOne({ _id: ObjectId("6b1e8076c3d8c95345606baa") });
const id = s._id.toString();
const move = (name, filter) => { const docs = db[name].find(filter).toArray(); if (docs.length) { db[name + "_test_backup"].insertMany(docs); db[name].deleteMany(filter); } return docs.length; };
print("signalements", move("reports", { targetId: id }));
print("notifications", move("notifications", { referenceId: id, type: { $in: ["REPORT_ALERT", "MODERATION"] } }));
print("journal", move("moderation_actions", { targetId: id }));
db.services.updateOne({ _id: s._id }, { $set: { status: "ACTIVE" } });
print("ok");'
