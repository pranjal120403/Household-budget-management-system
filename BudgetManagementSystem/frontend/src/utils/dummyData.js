// src/utils/dummyData.js
import FoodImage from '../assets/food.jpg';
import Shopping from '../assets/shooping.jpg';
import Travel from '../assets/travel.jpg';
import Housing from '../assets/housing.jpg';
import Groceries from '../assets/Groceries.jpg';
import Coffee from '../assets/Coffee.jpg';
import Clothing from '../assets/Clothing.jpg';
import lectronics from '../assets/Electronics.jpg';
import General from '../assets/Genrel.jpg';
import Bus_Train from '../assets/Bus_Train.jpg';
import Flights from '../assets/Flights.jpg';
import Ride from '../assets/Ride.jpg';
import Rent from '../assets/Rent.jpg';
import Utilities from '../assets/Utilities.jpg';
import Restaurant from '../assets/Restaurant.jpg';


// 1. Export the main categories data
export const DUMMY_CATEGORIES = [
    { id: 1, name: 'Food & Drink', hi_name: 'भोजन और पेय', imageUrl: FoodImage },
    { id: 2, name: 'Shopping', hi_name: 'खरीददारी', imageUrl: Shopping },
    { id: 3, name: 'Travel', hi_name: 'यात्रा', imageUrl: Travel },
    { id: 4, name: 'Housing', hi_name: 'आवास', imageUrl: Housing },
];

// 2. Define the subcategories data (MUST be defined before it is used)
const SUBCATEGORIES_DATA = {
    1: [ // Food & Drink
        { id: 101, name: 'Groceries', hi_name: 'किराना', imageUrl: Groceries },
        { id: 102, name: 'Restaurant', hi_name: 'रेस्तरां', imageUrl: Restaurant },
        { id: 103, name: 'Coffee', hi_name: 'कॉफी', imageUrl: Coffee },
    ],
    2: [ // Shopping
        { id: 201, name: 'Clothing', hi_name: 'कपड़े', imageUrl: Clothing },
        { id: 202, name: 'Electronics', hi_name: 'इलेक्ट्रॉनिक्स', imageUrl: lectronics },
        { id: 203, name: 'General', hi_name: 'सामान्य', imageUrl: General },
    ],
    // ... add categories 3 and 4 here
    3: [ // Travel
        { id: 301, name: 'Bus/Train', hi_name: 'बस/ट्रेन', imageUrl: Bus_Train },
        { id: 302, name: 'Flights', hi_name: 'उड़ानें', imageUrl: Flights },
        { id: 303, name: 'Taxi/Ride', hi_name: 'टैक्सी/राइड', imageUrl: Ride },
    ],
    4: [ // Housing
        { id: 401, name: 'Rent', hi_name: 'किराया', imageUrl: Rent },
        { id: 402, name: 'Utilities', hi_name: 'उपयोगिताएँ', imageUrl: Utilities },
    ],
};

// 3. Export the getSubcategories function
export const getSubcategories = (categoryId) => {
    // This line uses SUBCATEGORIES_DATA, so it must be defined above.
    return SUBCATEGORIES_DATA[categoryId] || [];
};