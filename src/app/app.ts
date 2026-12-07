
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createWorker, Worker } from 'tesseract.js';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  // Product Search
  searchTerm = '';
  selectedProduct: any = null;
  searchMessage = '';

  // Image Upload and OCR
  selectedFileName = '';
  selectedImage: string | null = null;
  extractedText = '';
  isProcessing = false;
  ocrMessage = '';

  // Nutrition and Allergen Information
  nutritionInfo: any = null;
  allergens: string[] = [];

  // Sample Products
  products = [
    {
      name: 'Milk',
      icon: '🥛',
      category: 'DAIRY',
      calories: '120 kcal',
      protein: '8 g',
      sugar: '5 g',
      fat: '6 g'
    },
    {
      name: 'Chocolate',
      icon: '🍫',
      category: 'SNACKS',
      calories: '250 kcal',
      protein: '4 g',
      sugar: '25 g',
      fat: '14 g'
    },
    {
      name: 'Biscuits',
      icon: '🍪',
      category: 'BAKERY',
      calories: '180 kcal',
      protein: '3 g',
      sugar: '12 g',
      fat: '8 g'
    },
    {
      name: 'Yogurt',
      icon: '🥣',
      category: 'DAIRY',
      calories: '95 kcal',
      protein: '5 g',
      sugar: '7 g',
      fat: '3 g'
    }
  ];

  // Search Product
  searchProduct() {
    const q = this.searchTerm.trim().toLowerCase();

    this.selectedProduct =
      this.products.find(
        p => p.name.toLowerCase() === q
      ) || null;

    this.searchMessage = !q
      ? 'Please enter a product name.'
      : this.selectedProduct
        ? ''
        : 'Try Milk, Chocolate, Biscuits or Yogurt.';
  }

  // Upload Image and Perform OCR
  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.ocrMessage = 'Please select an image file.';
      return;
    }

    if (this.selectedImage) {
      URL.revokeObjectURL(this.selectedImage);
    }

    this.selectedFileName = file.name;
    this.selectedImage = URL.createObjectURL(file);

    this.extractedText = '';
    this.nutritionInfo = null;
    this.allergens = [];

    this.isProcessing = true;
    this.ocrMessage = 'Reading product label…';

    let worker: Worker | null = null;

    try {
      worker = await createWorker('eng');

      const result = await worker.recognize(file);

      this.extractedText = result.data.text.trim();

      if (this.extractedText) {
        this.extractNutrition(this.extractedText);
        this.detectAllergens(this.extractedText);

        this.ocrMessage =
          'Scan complete. Please verify the results.';
      } else {
        this.ocrMessage =
          'No readable text found. Try a clearer image.';
      }

    } catch (e) {
      console.error(e);

      this.ocrMessage =
        'Could not read this image. Please try another.';

    } finally {
      if (worker) {
        await worker.terminate();
      }

      this.isProcessing = false;
    }
  }

  // Extract Nutrition Information
  extractNutrition(t: string) {

    const get = (r: RegExp[]) => {
      for (const x of r) {
        const m = t.match(x);

        if (m?.[1]) {
          return m[1];
        }
      }

      return 'Not found';
    };

    this.nutritionInfo = {

      calories: get([
        /energy\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*k?cal/i,
        /calories\s*[:\-]?\s*(\d+(?:\.\d+)?)/i
      ]),

      protein: get([
        /protein\s*[:\-]?\s*(\d+(?:\.\d+)?)/i
      ]),

      sugar: get([
        /(?:total\s+)?sugars?\s*[:\-]?\s*(\d+(?:\.\d+)?)/i
      ]),

      fat: get([
        /(?:total\s+)?fat\s*[:\-]?\s*(\d+(?:\.\d+)?)/i
      ])

    };
  }

  // Detect Common Allergen Keywords
  detectAllergens(t: string) {

    const list = [
      'Milk',
      'Peanuts',
      'Tree Nuts',
      'Almond',
      'Cashew',
      'Soy',
      'Wheat',
      'Gluten',
      'Egg',
      'Fish',
      'Shellfish',
      'Sesame'
    ];

    this.allergens = list.filter(
      x => t.toLowerCase().includes(x.toLowerCase())
    );
  }

  // Clear Uploaded Image and Results
  clearUpload(input?: HTMLInputElement) {

    if (this.selectedImage) {
      URL.revokeObjectURL(this.selectedImage);
    }

    this.selectedImage = null;
    this.selectedFileName = '';
    this.extractedText = '';
    this.nutritionInfo = null;
    this.allergens = [];
    this.ocrMessage = '';

    if (input) {
      input.value = '';
    }
  }

  // Scroll to Product Search Section
  scrollToSearch() {
    document
      .getElementById('search')
      ?.scrollIntoView({ behavior: 'smooth' });
  }

}
