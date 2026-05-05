const User = require("../models/User");
const Listing = require("../models/Listing");
const ChatThread = require("../models/ChatThread");
const Message = require("../models/Message");
const { sampleUsers, sampleListings } = require("./seedData");

async function seedDatabase() {
  const existing = await User.countDocuments();
  if (existing > 0) {
    return;
  }

  const createdUsers = [];
  for (const userData of sampleUsers) {
    const user = await User.create(userData);
    createdUsers.push(user);
  }

  const sellerA = createdUsers.find((item) => item.email === "seller@automart.pk");
  const sellerB = createdUsers.find((item) => item.email === "cityauto@automart.pk");
  const buyer = createdUsers.find((item) => item.email === "buyer@automart.pk");

  const listings = [];
  for (let index = 0; index < sampleListings.length; index += 1) {
    const listingData = sampleListings[index];
    const seller = index % 2 === 0 ? sellerA : sellerB;

    const listing = await Listing.create({
      ...listingData,
      seller: seller._id,
      views: 200 + index * 73,
    });
    listings.push(listing);
  }

  const firstListing = listings[0];
  if (firstListing && buyer && sellerA) {
    const thread = await ChatThread.create({
      listing: firstListing._id,
      buyer: buyer._id,
      seller: sellerA._id,
      lastMessageAt: new Date(),
    });

    await Message.create([
      {
        thread: thread._id,
        sender: buyer._id,
        text: "Assalam o Alaikum, is this Corolla still available?",
      },
      {
        thread: thread._id,
        sender: sellerA._id,
        text: "Wa Alaikum Salam, yes available. You can schedule an inspection.",
      },
    ]);
  }
}

module.exports = { seedDatabase };
