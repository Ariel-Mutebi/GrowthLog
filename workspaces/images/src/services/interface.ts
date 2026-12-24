type Permission = {
  imageId: string;
  uploadUrl: string;
}

export interface ImageService<RequestUploadData, ConfirmUploadData> {
  requestUpload(data: RequestUploadData): Promise<Permission>;
  confirmUpload(data: ConfirmUploadData): Promise<void>;
}
