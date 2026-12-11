

# Acceptance Criteria

## US1: Report a lost or found item
- AC1.1: Given I open the homepage, when it loads, then I see two buttons, "I Lost Something" and "I Found Something", and clicking either one opens its reporting form.
- AC1.2: Given the reporting form is open, when I look at it, then I see fields for Item Name, Category, Location, Date, Description, Contact Information (Email or Messenger), and a Picture upload.
- AC1.3: Given I filled in the form, when I click "Post Item", then the form closes and my item appears in the list of recently posted items.
- AC1.4: Given I left a required field empty, when I click "Post Item", then I see a message telling me which field to fill in and the item is not posted.

## US2: View recently posted items and their details
- AC2.1: Given I open the homepage, when it loads, then I see recently posted items as cards, each showing the item's picture, name, location, and date.
- AC2.2: Given I see an item card, when I click it, then I see the item's full details, including its description and contact information.
- AC2.3: Given I open the site on a phone or a computer, when the page loads, then the cards and buttons fit the screen and I do not need to scroll sideways.
- AC2.4: Given no items have been posted yet, when I open the homepage, then I see the message "No items posted yet."

## US3: Search and filter items
- AC3.1: Given I open the homepage, when it loads, then I see a search bar above or beside the list of recently posted items.
- AC3.2: Given I see the list of items, when I choose a category (ID/Card, Wallets, Phones, Keys, USBs, or School Supplies), then only items in that category are shown.
- AC3.3: Given I type a keyword in the search bar, when I search, then only the item cards matching my keyword are shown.
- AC3.4: Given no item matches my search or filter, when the results update, then I see the message "No items found."
