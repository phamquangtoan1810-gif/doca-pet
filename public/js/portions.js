/**
 * DOCA PET — Logic ước lượng khẩu phần hằng ngày theo Chó / Mèo, cân nặng, thể trạng & vận động
 * Kết hợp gợi ý các món phù hợp từ kho 100 sản phẩm.
 */
(function (global) {
  'use strict';

  var CONDITION_MULTIPLIER = {
    cho: {
      'gay': 1.28,
      'can-doi': 1.0,
      'thua-can': 0.82,
      'con-non': 1.75
    },
    meo: {
      'gay': 1.24,
      'can-doi': 1.0,
      'thua-can': 0.84,
      'con-non': 1.7
    }
  };

  var ACTIVITY_MULTIPLIER = {
    cho: {
      'it': 1.25,
      'vua': 1.5,
      'nhieu': 1.85
    },
    meo: {
      'it': 1.08,
      'vua': 1.24,
      'nhieu': 1.42
    }
  };

  var CONDITION_LABEL = {
    'gay': 'Hơi gầy / Cần tăng cân',
    'can-doi': 'Thể trạng cân đối',
    'thua-can': 'Dễ tích mỡ / Cần giữ dáng',
    'con-non': 'Đang lớn (dưới 10–12 tháng)'
  };

  var ACTIVITY_LABEL = {
    'it': 'Chủ yếu ở trong nhà',
    'vua': 'Đi dạo / chơi đùa vừa phải',
    'nhieu': 'Chạy nhảy nhiều ngoài trời'
  };

  /**
   * Tính khẩu phần khuyến nghị theo cân nặng & thể trạng.
   * Công thức tham khảo năng lượng nghỉ ngơi RER = 70 * (kg ^ 0.75).
   */
  function calculatePortion(params) {
    var species = params.species === 'meo' ? 'meo' : 'cho';
    var rawWeight = parseFloat(params.weightKg);
    var weightKg = Number.isFinite(rawWeight) ? Math.max(0.4, Math.min(80, rawWeight)) : (species === 'meo' ? 4 : 8);
    var condition = CONDITION_MULTIPLIER[species][params.condition] ? params.condition : 'can-doi';
    var activity = ACTIVITY_MULTIPLIER[species][params.activity] ? params.activity : 'vua';
    var dietStyle = params.dietStyle || 'pate'; // 'pate' | 'mix' | 'hat-say'
    var concern = params.concern || ''; // '', 'ken-an', 'luoi-uong-nuoc', 'tieu-hoa', 'long-da'

    // Năng lượng nghỉ cơ bản (RER)
    var rer = 70 * Math.pow(weightKg, 0.75);
    var factor = CONDITION_MULTIPLIER[species][condition] * ACTIVITY_MULTIPLIER[species][activity];

    // Tránh đẩy hệ số quá cao cho thú cưng thừa cân dù vận động vừa
    if (condition === 'thua-can' && factor > 1.22) {
      factor = 1.22;
    }

    var dailyKcal = Math.round(rer * factor);

    // Mật độ năng lượng trung bình mỗi 100g theo dòng món DOCA PET
    var PATE_KCAL_PER_100G = 118;
    var HAT_KCAL_PER_100G = 396;

    var pateGrams = 0;
    var hatGrams = 0;

    if (dietStyle === 'pate') {
      pateGrams = Math.round((dailyKcal / PATE_KCAL_PER_100G) * 100);
    } else if (dietStyle === 'hat-say') {
      hatGrams = Math.round((dailyKcal / HAT_KCAL_PER_100G) * 100);
    } else {
      // Trộn 50% năng lượng Pate nấu chậm + 50% Hạt sấy lạnh
      pateGrams = Math.round(((dailyKcal * 0.5) / PATE_KCAL_PER_100G) * 100);
      hatGrams = Math.round(((dailyKcal * 0.5) / HAT_KCAL_PER_100G) * 100);
    }

    var totalGrams = pateGrams + hatGrams;

    // Gợi ý số bữa/ngày
    var mealsPerDay = 2;
    var mealNote = 'Chia làm 2 bữa chính (sáng & chiều tối) cách nhau 10–12 tiếng.';
    if (condition === 'con-non') {
      mealsPerDay = weightKg < 2 ? 4 : 3;
      mealNote = 'Bé đang lớn dạ dày còn nhỏ, nên chia ' + mealsPerDay + ' bữa rải đều trong ngày.';
    } else if (species === 'cho' && weightKg < 4) {
      mealsPerDay = 3;
      mealNote = 'Chó giống nhỏ dưới 4kg dễ tụt đường huyết nếu nhịn lâu, nên chia 3 bữa nhỏ.';
    } else if (species === 'meo') {
      mealsPerDay = 3;
      mealNote = 'Mèo thích ăn lắt nhắt, bạn có thể chia 2–3 bữa nhỏ (hoặc 2 bữa pate + 1 bữa hạt).';
    } else if (concern === 'tieu-hoa') {
      mealsPerDay = 3;
      mealNote = 'Bụng nhạy cảm nên chia 3 bữa nhỏ giúp ruột hấp thu nhẹ nhàng hơn.';
    }

    // Ước lượng lượng nước cần nạp tổng cộng (ml/ngày) & lượng nước có sẵn trong đồ ăn
    var waterTargetMl = Math.round(weightKg * 55);
    var moistureFromFoodMl = Math.round(pateGrams * 0.76 + hatGrams * 0.05);
    var extraWaterMl = Math.max(40, waterTargetMl - moistureFromFoodMl);

    // Tạo câu ghi chú thực tế từ bếp
    var tips = [];
    if (species === 'meo' && dietStyle === 'hat-say') {
      tips.push('Vì khẩu phần hoàn toàn là hạt khô sấy lạnh, bạn nên trộn thêm 1 gói súp thưởng hoặc ngâm chút nước ấm buổi chiều để mèo không thiếu nước.');
    } else if (dietStyle === 'pate') {
      tips.push('Ăn pate tươi đã cấp khoảng ' + moistureFromFoodMl + 'ml nước mỗi ngày — rất hợp cho mèo hoặc chó ít chịu uống nước lọc.');
    } else {
      tips.push('Cách chia gọn: buổi sáng ăn ' + hatGrams + 'g hạt sấy lạnh cho sạch răng, buổi chiều ăn ' + pateGrams + 'g pate ấm để bù nước.');
    }

    if (condition === 'thua-can') {
      tips.push('Không nên cắt giảm quá 20% khẩu phần đột ngột; hãy giữ đúng lượng gram này trong 3 tuần và hạn chế bánh thưởng ngoài bữa.');
    } else {
      tips.push('Nếu dùng thêm bánh thưởng khi tập lệnh, nhớ trừ nhẹ khoảng 10% lượng thức ăn chính trong ngày.');
    }

    var recommendations = recommendProducts({
      species: species,
      dietStyle: dietStyle,
      concern: concern,
      condition: condition
    });

    return {
      species: species,
      speciesLabel: species === 'meo' ? 'Mèo' : 'Chó',
      weightKg: weightKg,
      condition: condition,
      conditionLabel: CONDITION_LABEL[condition],
      activity: activity,
      activityLabel: ACTIVITY_LABEL[activity],
      dietStyle: dietStyle,
      concern: concern,
      dailyKcal: dailyKcal,
      pateGrams: pateGrams,
      hatGrams: hatGrams,
      totalGrams: totalGrams,
      mealsPerDay: mealsPerDay,
      gramsPerMeal: Math.round(totalGrams / mealsPerDay),
      patePerMeal: Math.round(pateGrams / mealsPerDay),
      hatPerMeal: Math.round(hatGrams / mealsPerDay),
      mealNote: mealNote,
      waterTargetMl: waterTargetMl,
      moistureFromFoodMl: moistureFromFoodMl,
      extraWaterMl: extraWaterMl,
      tips: tips,
      recommendations: recommendations
    };
  }

  /**
   * Chấm điểm và đề xuất 4 món phù hợp nhất từ kho 100 món.
   */
  function recommendProducts(criteria) {
    var catalog = (global.DocaCatalog && global.DocaCatalog.products) || [];
    var scored = [];

    for (var i = 0; i < catalog.length; i += 1) {
      var item = catalog[i];
      // Chỉ gợi ý đồ ăn (bỏ qua phụ kiện) và món còn hàng ở ít nhất một quy cách.
      // Hàng của hãng chưa nhập số liệu dinh dưỡng vẫn được gợi ý; lượng ăn theo bảng in trên bao bì.
      if (!item.isFood) continue;
      if (!item.variants.some(function (v) { return v.stock > 0; })) continue;
      if (item.species !== criteria.species && item.species !== 'chung') {
        continue;
      }

      var score = 0;
      if (item.species === criteria.species) score += 20;
      else score += 8;

      if (criteria.dietStyle === 'pate' && item.category === 'pate') score += 35;
      else if (criteria.dietStyle === 'hat-say' && (item.category === 'hat-say' || item.category === 'hat-kho')) score += 35;
      else if (criteria.dietStyle === 'mix' && (item.category === 'pate' || item.category === 'hat-say' || item.category === 'hat-kho')) score += 30;

      if (criteria.concern && (item.needs || []).indexOf(criteria.concern) !== -1) {
        score += 28;
      }

      if (criteria.concern === 'luoi-uong-nuoc' && item.category === 'sup-thuong') {
        score += 32;
      }

      if (criteria.condition === 'con-non' && /con|chim cút|lòng đỏ|dê|gà tây/i.test(item.name)) {
        score += 12;
      }

      if (criteria.condition === 'thua-can' && ((item.nutrition && item.nutrition.kcalPer100g <= 115) || item.category === 'sup-thuong')) {
        score += 12;
      }

      if (item.featured) score += 6;

      scored.push({ product: item, score: score });
    }

    scored.sort(function (a, b) {
      return b.score - a.score;
    });

    // Khi chọn kiểu ăn Mix hoặc Lười uống nước, giữ đa dạng dòng món
    var picked = [];
    var usedCategories = {};

    for (var j = 0; j < scored.length && picked.length < 4; j += 1) {
      var p = scored[j].product;
      var catCount = usedCategories[p.category] || 0;
      if (criteria.dietStyle === 'mix' && catCount >= 2) continue;
      if (picked.length < 3 || catCount < 3) {
        picked.push(p);
        usedCategories[p.category] = catCount + 1;
      }
    }

    // Dự phòng nếu chưa đủ 4 món
    for (var k = 0; k < scored.length && picked.length < 4; k += 1) {
      if (picked.indexOf(scored[k].product) === -1) {
        picked.push(scored[k].product);
      }
    }

    return picked;
  }

  global.DocaPortions = {
    calculate: calculatePortion,
    recommendProducts: recommendProducts
  };
})(window);
