#!/usr/bin/env bash
# Retire le contact Salma <-> Nizar, la conversation et ses messages (copies dans *_test_backup).
cd "$(dirname "$0")"
./mongo.sh '
const s = db.users.findOne({ email: "salma.cliente@testehkni.tn" })._id.toString();
const n = db.users.findOne({ email: "nizar.haddad@testehkni.tn" })._id.toString();
const move = (name, filter) => { const docs = db[name].find(filter).toArray(); if (docs.length) { db[name + "_test_backup"].insertMany(docs); db[name].deleteMany(filter); } return docs.length; };
const convs = db.conversations.find({ $and: [ { $or: [ { customerId: s }, { participantIds: s } ] }, { $or: [ { providerId: n }, { participantIds: n } ] } ] }).toArray().map((c) => c._id.toString());
print("messages", move("messages", { conversationId: { $in: convs } }));
print("conversations", move("conversations", { _id: { $in: convs.map((c) => ObjectId(c)) } }));
print("contacts", move("contacts", { $or: [ { requesterId: s, targetId: n }, { requesterId: n, targetId: s } ] }));
print("notifications", move("notifications", { recipientId: { $in: [s, n] }, type: { $in: ["CONTACT_REQUEST", "CONTACT_ACCEPTED", "NEW_MESSAGE", "MESSAGE_RECEIVED"] } }));'
