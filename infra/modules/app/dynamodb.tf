resource "aws_dynamodb_table" "todos" {
  name         = "${local.prefix}-todos"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "owner_id"
  range_key    = "todo_id"

  deletion_protection_enabled = var.deletion_protection_enabled

  point_in_time_recovery {
    enabled = var.point_in_time_recovery_enabled
  }

  attribute {
    name = "owner_id"
    type = "S"
  }

  attribute {
    name = "todo_id"
    type = "S"
  }
}
