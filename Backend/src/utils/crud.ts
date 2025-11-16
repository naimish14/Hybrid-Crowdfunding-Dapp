import { ObjectLiteral, Repository , DeepPartial } from "typeorm";

export const create =  async <T extends ObjectLiteral >(repo: Repository<T>, data: DeepPartial<T>) => {
    const newItem = repo.create(data);
    return await repo.save(newItem);
};


export const findAll = async<T extends ObjectLiteral>(repo:Repository<T>) => {
    return await repo.find();
};


export const findById = async<T extends ObjectLiteral>(repo:Repository<T>, id:number) =>{
    return await repo.findOneBy({id} as any);
};


export const updateById = async<T extends ObjectLiteral>(repo:Repository<T>, id:number, data:DeepPartial<T>) => {
    await repo.update(id, data as any);
    return await findById(repo, id);
};


export const deleteById = async<T extends ObjectLiteral>(repo:Repository<T>, id:number) => {
   return await repo.delete(id);
   
};

