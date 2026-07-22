import { Types } from "mongoose";
import { MedicineModel } from "../models/medicine.model";
import { CategoryModel } from "../models/category.model";
import { ApiError } from "../utils/apiError";
import { slugify } from "../utils/slugify";
import {
  ListMedicinesQuery,
  CreateMedicineDTO,
  UpdateMedicineDTO,
  CategoryDTO,
} from "../dtos/catalog.dto";

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertObjectId = (id: string) => {
  if (!Types.ObjectId.isValid(id)) throw ApiError.notFound();
};

export class CatalogService {
  async listCategories() {
    return CategoryModel.find().sort({ name: 1 }).select("name slug description");
  }

  async listMedicines(query: ListMedicinesQuery) {
    const filter: Record<string, unknown> = { isActive: true };

    if (query.search) {
      const rx = new RegExp(escapeRegex(query.search), "i");
      filter.$or = [{ name: rx }, { genericName: rx }];
    }
    if (query.category) {
      const cat = await CategoryModel.findOne({ slug: query.category });
      if (!cat) return { items: [], total: 0, page: 1, pages: 0 };
      filter.category = cat._id;
    }
    if (query.rx) {
      filter.requiresPrescription = query.rx === "true";
    }

    const total = await MedicineModel.countDocuments(filter);
    const pages = Math.ceil(total / query.limit);
    const items = await MedicineModel.find(filter)
      .populate("category", "name slug")
      .sort({ name: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .select("-__v");

    return { items, total, page: query.page, pages };
  }

  async getMedicineBySlug(slug: string) {
    const med = await MedicineModel.findOne({
      slug: slug.toLowerCase(),
      isActive: true,
    }).populate("category", "name slug");
    if (!med) throw ApiError.notFound("Medicine not found");
    return med;
  }

  async adminListMedicines(query: ListMedicinesQuery) {
    const filter: Record<string, unknown> = {};
    if (query.search) {
      const rx = new RegExp(escapeRegex(query.search), "i");
      filter.$or = [{ name: rx }, { genericName: rx }];
    }
    const total = await MedicineModel.countDocuments(filter);
    const items = await MedicineModel.find(filter)
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit);
    return { items, total, page: query.page, pages: Math.ceil(total / query.limit) };
  }

  async createMedicine(dto: CreateMedicineDTO) {
    assertObjectId(dto.categoryId);
    const category = await CategoryModel.findById(dto.categoryId);
    if (!category) throw ApiError.badRequest("Category does not exist");

    const slug = slugify(`${dto.name} ${dto.strength ?? ""}`);
    const exists = await MedicineModel.findOne({ slug });
    if (exists) throw ApiError.conflict("A medicine with this name already exists");

    return MedicineModel.create({
      name: dto.name,
      slug,
      genericName: dto.genericName,
      description: dto.description,
      category: category._id,
      price: dto.price,
      stock: dto.stock,
      requiresPrescription: dto.requiresPrescription,
      maxQtyPerOrder: dto.maxQtyPerOrder,
      maxQtyPer30Days: dto.maxQtyPer30Days,
      dosageForm: dto.dosageForm,
      strength: dto.strength,
      imageUrl: dto.imageUrl,
    });
  }

  async updateMedicine(id: string, dto: UpdateMedicineDTO) {
    assertObjectId(id);
    const med = await MedicineModel.findById(id);
    if (!med) throw ApiError.notFound("Medicine not found");

    if (dto.categoryId) {
      assertObjectId(dto.categoryId);
      const category = await CategoryModel.findById(dto.categoryId);
      if (!category) throw ApiError.badRequest("Category does not exist");
      med.category = category._id;
    }

    if (dto.name !== undefined) med.name = dto.name;
    if (dto.genericName !== undefined) med.genericName = dto.genericName;
    if (dto.description !== undefined) med.description = dto.description;
    if (dto.price !== undefined) med.price = dto.price;
    if (dto.stock !== undefined) med.stock = dto.stock;
    if (dto.requiresPrescription !== undefined)
      med.requiresPrescription = dto.requiresPrescription;
    if (dto.maxQtyPerOrder !== undefined) med.maxQtyPerOrder = dto.maxQtyPerOrder;
    if (dto.maxQtyPer30Days !== undefined)
      med.maxQtyPer30Days = dto.maxQtyPer30Days;
    if (dto.dosageForm !== undefined) med.dosageForm = dto.dosageForm;
    if (dto.strength !== undefined) med.strength = dto.strength;
    if (dto.imageUrl !== undefined) med.imageUrl = dto.imageUrl;

    await med.save();
    return med;
  }

  async setMedicineActive(id: string, isActive: boolean) {
    assertObjectId(id);
    const med = await MedicineModel.findById(id);
    if (!med) throw ApiError.notFound("Medicine not found");
    med.isActive = isActive;
    await med.save();
    return med;
  }

  async createCategory(dto: CategoryDTO) {
    const slug = slugify(dto.name);
    const exists = await CategoryModel.findOne({ slug });
    if (exists) throw ApiError.conflict("Category already exists");
    return CategoryModel.create({ name: dto.name, slug, description: dto.description });
  }

  async updateCategory(id: string, dto: CategoryDTO) {
    assertObjectId(id);
    const cat = await CategoryModel.findById(id);
    if (!cat) throw ApiError.notFound("Category not found");
    cat.name = dto.name;
    cat.slug = slugify(dto.name);
    cat.description = dto.description;
    await cat.save();
    return cat;
  }

  async deleteCategory(id: string) {
    assertObjectId(id);
    const inUse = await MedicineModel.exists({ category: id });
    if (inUse)
      throw ApiError.conflict("Cannot delete a category that has medicines");
    const result = await CategoryModel.findByIdAndDelete(id);
    if (!result) throw ApiError.notFound("Category not found");
  }
}